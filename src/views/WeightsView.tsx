/**
 * 가중치 설정 화면 (WeightsView)
 * - 가격·거리·면적·집 상태 4가지 항목의 비중(합계 100%)을 슬라이더로 조정하고,
 *   추천 조합 선택 및 실제 매물 기준 점수 계산 예시를 미리 확인할 수 있습니다.
 */
import React, { useEffect, useMemo, useState } from 'react';
import { useApp } from '../context/AppContext';
import {
  SCORE_DESCRIPTIONS,
  SCORE_LABELS,
  WEIGHT_KEYS,
  WEIGHT_PRESETS,
} from '../data/defaults';
import type { WeightKey, Weights } from '../types/room';
import { calcDistanceFromReference } from '../utils/geo';
import { calcScoreParts, isRoomEvaluated } from '../utils/score';
import { monthlyCost } from '../utils/storage';

export function WeightsView() {
  const {
    rooms,
    weights,
    presetIndex,
    referenceAddress,
    applyAndSaveWeights,
    showConfirm,
    showToast,
    goBack,
  } = useApp();

  const [draftWeights, setDraftWeights] = useState<Weights>(() => ({ ...weights }));
  const [draftPreset, setDraftPreset] = useState<number>(() => presetIndex);
  const [presetModalOpen, setPresetModalOpen] = useState(false);

  useEffect(() => {
    setDraftWeights({ ...weights });
  }, [weights]);

  useEffect(() => {
    setDraftPreset(presetIndex);
  }, [presetIndex]);

  useEffect(() => {
    if (!presetModalOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setPresetModalOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [presetModalOpen]);

  const activePreset = WEIGHT_PRESETS[draftPreset] || WEIGHT_PRESETS[0];
  const isSameAsPreset = WEIGHT_KEYS.every((k) => draftWeights[k] === activePreset.w[k]);

  // 한 항목 슬라이더를 움직일 때 나머지 3개 항목 비율을 자동 재분배해 항상 합계 100% 유지
  const setWeight = (key: WeightKey, value: number) => {
    const newValue = Math.min(100, Math.max(0, Number(value) || 0));
    const others = WEIGHT_KEYS.filter((k) => k !== key);
    const rest = 100 - newValue;
    const othersSum = others.reduce((acc, k) => acc + (Number(draftWeights[k]) || 0), 0);

    const next: Record<WeightKey, number> = { ...draftWeights, [key]: newValue };
    others.forEach((k) => {
      next[k] =
        othersSum > 0
          ? ((Number(draftWeights[k]) || 0) / othersSum) * rest
          : rest / others.length;
    });

    const rounded: Weights = { price: 0, dist: 0, area: 0, env: 0, [key]: newValue };
    let total = newValue;
    others.forEach((k) => {
      rounded[k] = Math.round(next[k] / 5) * 5;
      total += rounded[k];
    });
    // 5% 단위 반올림 오차만큼 나머지 항목에 5%씩 더해 총합 100% 보정
    let diff = 100 - total;
    const order = [...others].sort((a, b) => next[b] - next[a]);
    let guard = 0;
    while (diff !== 0 && guard < 40) {
      const target = order[guard % order.length];
      if (diff > 0) {
        rounded[target] += 5;
        diff -= 5;
      } else if (rounded[target] >= 5) {
        rounded[target] -= 5;
        diff += 5;
      }
      guard += 1;
    }
    rounded[key] = newValue;
    setDraftWeights(rounded);
  };

  const handleReset = () => {
    showConfirm({
      title: '비율을 초기화할까요?',
      desc: `선택한 조합의 초기값으로 초기화합니다. 현재 추천 조합 : (${activePreset.name})`,
      onConfirm: () => {
        const nextW = { ...activePreset.w };
        setDraftWeights(nextW);
        applyAndSaveWeights(nextW, draftPreset);
        showToast(`${activePreset.name} 조합으로 되돌렸어요.`);
      },
    });
  };

  const handleSave = () => {
    applyAndSaveWeights(draftWeights, draftPreset);
    showToast('가중치를 저장했어요.');
    goBack('home');
  };

  const activeRooms = useMemo(() => rooms.filter((r) => !r.closed), [rooms]);
  const evaluatedActiveRooms = useMemo(
    () => activeRooms.filter((r) => isRoomEvaluated(r)),
    [activeRooms],
  );

  // '점수 계산 방법' 토글 내부에서 실시간 계산 예시로 보여줄 평가 완료 매물 선택
  const [exampleRoomId, setExampleRoomId] = useState<string>('');

  const selectedExampleRoom = useMemo(() => {
    if (!evaluatedActiveRooms.length) return undefined;
    const found = evaluatedActiveRooms.find((r) => String(r.id) === exampleRoomId);
    if (found) return found;
    let best = evaluatedActiveRooms[0];
    let bestTotal = -1;
    evaluatedActiveRooms.forEach((r) => {
      const total = calcScoreParts(r, activeRooms, draftWeights, referenceAddress).total;
      if (total > bestTotal) {
        bestTotal = total;
        best = r;
      }
    });
    return best;
  }, [activeRooms, draftWeights, evaluatedActiveRooms, exampleRoomId, referenceAddress]);

  const exampleBreakdown = useMemo(() => {
    if (!selectedExampleRoom) return null;
    const item = calcScoreParts(
      selectedExampleRoom,
      activeRooms,
      draftWeights,
      referenceAddress,
    ).item;
    const cost = Math.round(monthlyCost(selectedExampleRoom));
    const distInfo = calcDistanceFromReference(selectedExampleRoom, referenceAddress);
    const where = (score: number, best: string, worst: string) => {
      if (score >= 99.5) return `본 집 중 가장 ${best}`;
      if (score <= 0.5) return `본 집 중 가장 ${worst}`;
      return score >= 50 ? `평균보다 ${best}` : `평균보다 ${worst}`;
    };
    const raw: Record<WeightKey, string> = {
      price: `월 ${cost}만원 · ${where(item.price, '쌈', '비쌈')}`,
      dist: `${distInfo.minutes}분 · ${where(item.dist, '가까움', '멂')}`,
      area: `${Number(selectedExampleRoom.area) || 0}㎡ · ${where(item.area, '넓음', '좁음')}`,
      env: `별점 ${(item.env / 20).toFixed(1)} ÷ 5`,
    };
    let total = 0;
    const rows = WEIGHT_KEYS.map((k) => {
      const got = (item[k] * draftWeights[k]) / 100;
      total += got;
      return {
        key: k,
        label: SCORE_LABELS[k],
        sub: raw[k],
        score: Math.round(item[k]),
        weight: draftWeights[k],
        got: got.toFixed(1),
      };
    });
    return { rows, total: Math.round(total) };
  }, [activeRooms, draftWeights, referenceAddress, selectedExampleRoom]);

  return (
    <section aria-label="가중치 설정">
      <div className="weight-overview">
        <div className="weight-overview-head">
          <p className="weight-overview-title">
            지금 비율{' '}
            <span id="weight-preset-name" className="weight-preset-name">
              <span className="preset-chip">{activePreset.name}</span>
              {!isSameAsPreset && <span className="preset-edited">직접 조정</span>}
            </span>
          </p>
          <div className="weight-head-btns">
            <button
              type="button"
              className="weight-reset-btn"
              onClick={() => setPresetModalOpen(true)}
            >
              추천 조합
            </button>
            <button
              type="button"
              className="weight-reset-btn is-danger"
              onClick={handleReset}
            >
              초기화
            </button>
          </div>
        </div>

        <div id="weight-overview-bar" className="weight-overview-bar">
          {WEIGHT_KEYS.map((key) => {
            const val = draftWeights[key];
            return (
              <span
                key={key}
                className={`seg-${key} tabular-nums`}
                style={{ width: `${val}%` }}
                title={`${SCORE_LABELS[key]} ${val}%`}
              >
                {val >= 8 ? `${val}%` : ''}
              </span>
            );
          })}
        </div>

        <ul className="weight-legend">
          {WEIGHT_KEYS.map((key) => (
            <li key={key} data-key={key}>
              <i className={`seg-${key}`} />
              <span>{SCORE_LABELS[key]}</span>
              <b className="tabular-nums">{draftWeights[key]}%</b>
            </li>
          ))}
        </ul>
      </div>

      <div className="weight-list">
        {WEIGHT_KEYS.map((key) => {
          const val = draftWeights[key];
          const meta = SCORE_DESCRIPTIONS[key];
          return (
            <div key={key} className="weight-card">
              <div className="weight-card-head">
                <span className={`weight-dot seg-${key}`} aria-hidden="true" />
                <div className="weight-title">
                  <span className="weight-name">{SCORE_LABELS[key]}</span>
                </div>
                <span className="weight-percent tabular-nums">{val}%</span>
              </div>
              <input
                id={`weight-${key}`}
                type="range"
                className="weight-slider"
                min={0}
                max={100}
                step={5}
                value={val}
                aria-label={`${SCORE_LABELS[key]} 비중`}
                aria-valuetext={`${val}%`}
                style={{ '--fill': `${val}%` } as React.CSSProperties}
                onChange={(e) => setWeight(key, Number(e.target.value))}
              />
              <div className="weight-scale">
                <span>{meta.low}</span>
                <span>중간</span>
                <span>{meta.high}</span>
              </div>
            </div>
          );
        })}
      </div>

      <details className="score-help">
        <summary>점수 계산 방법</summary>
        <ul>
          <li>가격: 보증금 환산액·월세·관리비 합계가 가장 낮은 매물 100점</li>
          <li>거리: 이동 시간이 가장 짧은 매물 100점</li>
          <li>면적: 전용면적이 가장 넓은 매물 100점</li>
          <li>집 상태: 현장 별점 평균 (5점 = 100점)</li>
        </ul>

        {!evaluatedActiveRooms.length ? (
          <p id="score-help-empty" className="score-example-note">
            평가한 매물이 없어요.
          </p>
        ) : (
          selectedExampleRoom &&
          exampleBreakdown && (
            <div id="score-example" className="score-example">
              <div className="score-example-head">
                <p className="score-example-title">실제 매물로 계산해 보기</p>
                <select
                  id="score-example-select"
                  className="score-example-select"
                  aria-label="계산 예시 매물 선택"
                  value={String(selectedExampleRoom.id)}
                  onChange={(e) => setExampleRoomId(e.target.value)}
                >
                  {evaluatedActiveRooms.map((r) => (
                    <option key={r.id} value={String(r.id)}>
                      {r.name || '이름 없는 매물'}
                    </option>
                  ))}
                </select>
              </div>
              <table className="score-example-table">
                <thead>
                  <tr>
                    <th>항목</th>
                    <th>항목 점수</th>
                    <th>비중</th>
                    <th>얻은 점수</th>
                  </tr>
                </thead>
                <tbody id="score-example-body">
                  {exampleBreakdown.rows.map((row) => (
                    <tr key={row.key}>
                      <th>
                        {row.label}
                        <span>{row.sub}</span>
                      </th>
                      <td className="tabular-nums">{row.score}점</td>
                      <td className="tabular-nums">× {row.weight}%</td>
                      <td className="tabular-nums">
                        <strong>{row.got}점</strong>
                      </td>
                    </tr>
                  ))}
                </tbody>
                <tfoot>
                  <tr>
                    <th colSpan={3}>합계 점수</th>
                    <td id="score-example-total" className="tabular-nums">
                      {exampleBreakdown.total}점
                    </td>
                  </tr>
                </tfoot>
              </table>
            </div>
          )
        )}
      </details>

      <div className="bottom-bar">
        <button type="button" className="btn-primary" onClick={handleSave}>
          저장
        </button>
      </div>

      {presetModalOpen && (
        <div
          id="preset-picker"
          className="room-picker-dim"
          onClick={(e) => {
            if (e.target === e.currentTarget) setPresetModalOpen(false);
          }}
        >
          <div
            className="room-picker preset-picker"
            role="dialog"
            aria-modal="true"
            aria-label="어떤 게 중요한가요?"
          >
            <div className="room-picker-head">
              <strong>어떤 게 중요한가요?</strong>
              <button
                type="button"
                className="room-picker-close"
                aria-label="닫기"
                onClick={() => setPresetModalOpen(false)}
              >
                ×
              </button>
            </div>
            <div className="weight-preset-grid">
              {WEIGHT_PRESETS.map((preset, idx) => {
                const selected = idx === draftPreset;
                return (
                  <button
                    key={preset.name}
                    type="button"
                    className={`weight-preset${selected ? ' is-selected' : ''}`}
                    aria-pressed={selected}
                    onClick={() => {
                      setDraftPreset(idx);
                      setDraftWeights({ ...preset.w });
                      setPresetModalOpen(false);
                    }}
                  >
                    <strong>
                      {preset.name}
                      {selected && <b className="preset-now">현재</b>}
                    </strong>
                    <span>{preset.desc}</span>
                    <em>
                      가격 {preset.w.price} · 거리 {preset.w.dist} · 면적 {preset.w.area} · 집 상태{' '}
                      {preset.w.env}
                    </em>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
