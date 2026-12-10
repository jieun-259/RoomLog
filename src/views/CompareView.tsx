/**
 * 매물 비교 화면 (CompareView)
 * - '전체 비교'(모바일 막대 차트 / PC 정렬 가능 표)와 '1:1 비교'(두 매물 항목별 우세 대결)
 *   두 가지 모드를 전환하며 거래 중인 매물들을 한눈에 비교합니다.
 */
import React, { useEffect, useMemo, useState } from 'react';
import { useApp } from '../context/AppContext';
import type { Room } from '../types/room';
import { calcDistanceFromReference } from '../utils/geo';
import { calcScoreParts, getRoomRank, isRoomEvaluated, sortByTotal } from '../utils/score';
import { calcActiveStarAverage, formatManwon, isJeonse, monthlyCost } from '../utils/storage';

type SortColKey = 'score' | 'price' | 'monthly' | 'area' | 'time' | 'floor' | 'star';

interface ColumnDef {
  key: SortColKey;
  label: string;
  better: 'high' | 'low' | '';
  val: (r: Room) => number | null;
  show: (v: number | null, r: Room) => string;
}

export function CompareView() {
  const { rooms, weights, referenceAddress, isDark, navigate, openRoomPicker } = useApp();
  const [compareMode, setCompareMode] = useState<'all' | 'one'>('all');
  const [sortKey, setSortKey] = useState<SortColKey>('score');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('desc');
  const [pairIds, setPairIds] = useState<[string | number, string | number] | null>(null);

  const activeRooms = useMemo(() => rooms.filter((r) => !r.closed), [rooms]);

  // 1:1 비교 기본 대상을 추천순 1위·2위 매물로 맞추고, 매물 변경 시 유효성 유지
  useEffect(() => {
    if (activeRooms.length < 2) {
      setPairIds(null);
      return;
    }
    const ranked = sortByTotal(activeRooms, weights, referenceAddress);
    setPairIds((prev) => {
      const aValid = prev && activeRooms.some((r) => String(r.id) === String(prev[0]));
      const bValid = prev && activeRooms.some((r) => String(r.id) === String(prev[1]));
      if (aValid && bValid && String(prev![0]) !== String(prev![1])) {
        return prev;
      }
      return [ranked[0].id, ranked[1].id];
    });
  }, [activeRooms, referenceAddress, weights]);

  const columns: ColumnDef[] = useMemo(
    () => [
      {
        key: 'score',
        label: '종합점수',
        better: 'high',
        val: (r) =>
          isRoomEvaluated(r)
            ? calcScoreParts(r, activeRooms, weights, referenceAddress).total
            : null,
        show: (v) => (v === null ? '평가 전' : `${v}점`),
      },
      {
        key: 'price',
        label: '보증금 / 월세',
        better: 'low',
        val: (r) => monthlyCost(r),
        show: (_v, r) =>
          isJeonse(r)
            ? `전세 ${formatManwon(r.deposit)}`
            : `${formatManwon(r.deposit)} / ${Number(r.rent) || 0}`,
      },
      {
        key: 'monthly',
        label: '한 달 비용',
        better: 'low',
        val: (r) => Math.round(monthlyCost(r)),
        show: (v) => `약 ${v}만원`,
      },
      {
        key: 'area',
        label: '면적',
        better: 'high',
        val: (r) => Number(r.area) || null,
        show: (v) => (v ? `${v}㎡` : '-'),
      },
      {
        key: 'time',
        label: '거리',
        better: 'low',
        val: (r) => calcDistanceFromReference(r, referenceAddress).minutes || null,
        show: (_v, r) => {
          const d = calcDistanceFromReference(r, referenceAddress);
          if (!d.minutes) return '-';
          return d.fromReference ? `${d.mode} ${d.minutes}분 (${d.distanceKm}km)` : `도보 ${d.minutes}분`;
        },
      },
      {
        key: 'floor',
        label: '층',
        better: '',
        val: (r) => Number(r.floor) || null,
        show: (v) => (v ? `${v}층` : '-'),
      },
      {
        key: 'star',
        label: '별점',
        better: 'high',
        val: (r) => {
          const avg = calcActiveStarAverage(r);
          return avg || null;
        },
        show: (v) => (v ? `★ ${v.toFixed(1)}` : '-'),
      },
    ],
    [activeRooms, referenceAddress, weights],
  );

  const rows = useMemo(() => {
    const mapped = activeRooms.map((r) => {
      const values: Record<SortColKey, number | null> = {
        score: null,
        price: null,
        monthly: null,
        area: null,
        time: null,
        floor: null,
        star: null,
      };
      columns.forEach((c) => {
        values[c.key] = c.val(r);
      });
      return { room: r, values };
    });

    mapped.sort((a, b) => {
      const x = a.values[sortKey];
      const y = b.values[sortKey];
      if (x === null && y === null) return 0;
      if (x === null) return 1;
      if (y === null) return -1;
      return sortDir === 'asc' ? x - y : y - x;
    });

    return mapped;
  }, [activeRooms, columns, sortDir, sortKey]);

  const bestValues = useMemo(() => {
    const best: Partial<Record<SortColKey, number>> = {};
    columns.forEach((c) => {
      if (!c.better) return;
      const vals = rows
        .filter((row) => row.values[c.key] !== null)
        .map((row) => row.values[c.key] as number);
      if (vals.length < 2) return;
      best[c.key] = c.better === 'high' ? Math.max(...vals) : Math.min(...vals);
    });
    return best;
  }, [columns, rows]);

  const handleSort = (key: SortColKey) => {
    if (sortKey === key) {
      setSortDir((prev) => (prev === 'desc' ? 'asc' : 'desc'));
    } else {
      setSortKey(key);
      setSortDir(key === 'price' || key === 'monthly' || key === 'time' ? 'asc' : 'desc');
    }
  };

  const arrow = sortDir === 'asc' ? ' ↑' : ' ↓';
  const markSrc = isDark ? './img/icon-mark-dark.svg' : './img/icon-mark.svg';
  const activeCol = columns.find((c) => c.key === sortKey) || columns[0];
  const activeNums = rows
    .map((r) => r.values[activeCol.key])
    .filter((v): v is number => v !== null);
  const maxV = activeNums.length ? Math.max(...activeNums) : 1;
  const minV = activeNums.length ? Math.min(...activeNums) : 0;

  // 1:1 비교용 선택 매물 쌍 조회
  const pairRooms = useMemo<[Room, Room] | null>(() => {
    if (!pairIds) return null;
    const roomA = activeRooms.find((r) => String(r.id) === String(pairIds[0]));
    const roomB = activeRooms.find((r) => String(r.id) === String(pairIds[1]));
    if (!roomA || !roomB) return null;
    return [roomA, roomB];
  }, [activeRooms, pairIds]);

  // 1:1 비교 테이블 행별 값 및 우세 항목 수 집계
  const oneOnOneData = useMemo(() => {
    if (!pairRooms) return null;
    const oneRows: {
      label: string;
      val: (r: Room) => number;
      show: (v: number, r: Room) => string;
      better?: 'low' | 'high';
      zeroOk?: boolean;
    }[] = [
      {
        label: '종합점수',
        val: (r) =>
          isRoomEvaluated(r)
            ? calcScoreParts(r, activeRooms, weights, referenceAddress).total
            : 0,
        show: (v, r) => (isRoomEvaluated(r) ? `${v}점` : '평가 전'),
        better: 'high',
        zeroOk: true,
      },
      {
        label: '보증금 / 월세',
        val: (r) => monthlyCost(r),
        show: (_v, r) =>
          isJeonse(r)
            ? `전세 ${formatManwon(r.deposit)}`
            : `${formatManwon(r.deposit)} / ${Number(r.rent) || 0}`,
        better: 'low',
      },
      {
        label: '한 달 비용',
        val: (r) => Math.round(monthlyCost(r)),
        show: (v) => `약 ${v}만원`,
        better: 'low',
      },
      {
        label: '면적',
        val: (r) => Number(r.area) || 0,
        show: (v) => (v ? `${v}㎡ (${(v / 3.3058).toFixed(1)}평)` : '-'),
        better: 'high',
      },
      {
        label: '거리',
        val: (r) => calcDistanceFromReference(r, referenceAddress).minutes || 0,
        show: (_v, r) => {
          const d = calcDistanceFromReference(r, referenceAddress);
          if (!d.minutes) return '-';
          return d.fromReference ? `${d.mode} ${d.minutes}분 (${d.distanceKm}km)` : `도보 ${d.minutes}분`;
        },
        better: 'low',
      },
      {
        label: '층',
        val: (r) => Number(r.floor) || 0,
        show: (v, r) => (v ? `${v}층${r.totalFloor ? ` / ${r.totalFloor}층` : ''}` : '-'),
      },
      {
        label: '별점 평균',
        val: (r) => calcActiveStarAverage(r),
        show: (v) => (v ? `★ ${v.toFixed(1)}` : '평가 전'),
        better: 'high',
        zeroOk: true,
      },
    ];

    const wins = [0, 0];
    const computedRows = oneRows.map((row) => {
      const v0 = row.val(pairRooms[0]);
      const v1 = row.val(pairRooms[1]);
      let win = -1;
      const hasBoth = row.zeroOk || (v0 !== 0 && v1 !== 0);
      if (row.better && hasBoth && v0 !== v1) {
        win = row.better === 'low' ? (v0 < v1 ? 0 : 1) : v0 > v1 ? 0 : 1;
        wins[win] += 1;
      }
      return { row, v0, v1, win };
    });

    return { wins, computedRows };
  }, [activeRooms, pairRooms, referenceAddress, weights]);

  const handlePickPairSlot = (slot: 0 | 1) => {
    if (!pairRooms) return;
    const other = slot === 0 ? 1 : 0;
    openRoomPicker({
      title: '비교할 매물 선택',
      currentId: pairRooms[slot].id,
      disabledId: pairRooms[other].id,
      disabledText: '비교 중인 매물',
      hideClosed: true,
      onPick: (pickedId) => {
        setPairIds((prev) => {
          if (!prev) return [pickedId, pickedId];
          return slot === 0 ? [pickedId, prev[1]] : [prev[0], pickedId];
        });
      },
    });
  };

  return (
    <>
      <div className="cmp-mode-bar">
        <div className="view-switch" role="tablist" aria-label="비교 방식">
          <button
            type="button"
            role="tab"
            aria-selected={compareMode === 'all'}
            className={`view-switch-btn${compareMode === 'all' ? ' is-active' : ''}`}
            onClick={() => setCompareMode('all')}
          >
            전체 비교
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={compareMode === 'one'}
            className={`view-switch-btn${compareMode === 'one' ? ' is-active' : ''}`}
            onClick={() => setCompareMode('one')}
          >
            1:1 비교
          </button>
        </div>
      </div>

      {!activeRooms.length ? (
        <p className="cmp-empty" id="cmp-empty">
          비교할 매물이 없어요.
        </p>
      ) : compareMode === 'one' ? (
        activeRooms.length < 2 || !pairRooms || !oneOnOneData ? (
          <p className="cmp-empty">1:1 비교를 위해 최소 2개의 매물이 필요해요.</p>
        ) : (
          <div className="cmp-one-card">
            <div className="compare-body">
              <div className="compare-heads">
                {pairRooms.map((room, slot) => {
                  const photo = (room.photos && room.photos[0]) || room.photo;
                  const rank = getRoomRank(room, activeRooms, weights, referenceAddress);
                  return (
                    <div key={`${slot}-${room.id}`} className="compare-head">
                      <div className="compare-photo">
                        {photo ? (
                          <img src={photo} alt="" referrerPolicy="no-referrer" />
                        ) : (
                          <img src={markSrc} alt="" className="compare-noimg" />
                        )}
                        {rank > 0 && <span className="compare-rank">{rank}위</span>}
                        <a
                          className="compare-link"
                          href={`?view=detail&id=${room.id}`}
                          aria-label={`${room.name} 상세 보기`}
                          onClick={(e) => {
                            e.preventDefault();
                            navigate('detail', room.id);
                          }}
                        >
                          상세
                          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                            <polyline points="9 18 15 12 9 6" />
                          </svg>
                        </a>
                      </div>
                      <button
                        type="button"
                        className="compare-change"
                        onClick={() => handlePickPairSlot(slot as 0 | 1)}
                      >
                        <strong>{room.name || '이름 없는 매물'}</strong>
                        <span>바꾸기</span>
                      </button>
                    </div>
                  );
                })}
                <span className="compare-vs" aria-hidden="true">
                  VS
                </span>
              </div>

              <div className="compare-tally">
                <span className={oneOnOneData.wins[0] > oneOnOneData.wins[1] ? 'is-lead' : ''}>
                  <b>{oneOnOneData.wins[0]}</b>개 항목 우세
                </span>
                <span className="compare-tally-mid">VS</span>
                <span className={oneOnOneData.wins[1] > oneOnOneData.wins[0] ? 'is-lead' : ''}>
                  <b>{oneOnOneData.wins[1]}</b>개 항목 우세
                </span>
              </div>

              <div className="compare-table">
                {oneOnOneData.computedRows.map(({ row, v0, v1, win }) => (
                  <div key={row.label} className="compare-row">
                    <span className={`compare-val${win === 0 ? ' is-better' : ''}`}>
                      {row.show(v0, pairRooms[0])}
                    </span>
                    <span className="compare-label">{row.label}</span>
                    <span className={`compare-val${win === 1 ? ' is-better' : ''}`}>
                      {row.show(v1, pairRooms[1])}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )
      ) : (
        <>
          {/* Mobile & Tablet: Sort chips + Bar ranking list */}
          <div className="cmp-sort-chips" id="cmp-sort-chips">
            {columns.map((c) => {
              const on = c.key === sortKey;
              return (
                <button
                  key={c.key}
                  type="button"
                  className={`cmp-chip${on ? ' is-on' : ''}`}
                  aria-pressed={on}
                  onClick={() => handleSort(c.key)}
                >
                  {c.label}
                  {on ? arrow : ''}
                </button>
              );
            })}
          </div>

          <div className="cmp-cards" id="cmp-cards">
            <p className="cmp-bars-title">
              <span className="cmp-bars-name">
                <strong>{activeCol.label}</strong> 기준
              </span>
              {activeCol.better && (
                <span>{activeCol.better === 'low' ? '낮을수록 좋음' : '높을수록 좋음'}</span>
              )}
            </p>

            {rows.map(({ room: r, values }) => {
              const v = values[activeCol.key];
              let pct = 0;
              if (v !== null && v > 0) {
                pct =
                  activeCol.better === 'low'
                    ? Math.round((minV / v) * 100)
                    : Math.round((v / (maxV || 1)) * 100);
              }
              const place =
                v !== null && activeCol.better
                  ? 1 +
                    activeNums.filter((o) =>
                      activeCol.better === 'low' ? o < v : o > v,
                    ).length
                  : '-';
              const isBest =
                bestValues[activeCol.key] !== undefined &&
                v === bestValues[activeCol.key];
              const photo = (r.photos && r.photos[0]) || r.photo;

              return (
                <a
                  key={r.id}
                  href={`?view=detail&id=${r.id}`}
                  className={`cmp-bar-row${isBest ? ' is-best' : ''}`}
                  onClick={(e) => {
                    e.preventDefault();
                    navigate('detail', r.id);
                  }}
                >
                  <span className="cmp-bar-place">{place}</span>
                  <span className="cmp-thumb">
                    {photo ? (
                      <img src={photo} alt="" referrerPolicy="no-referrer" />
                    ) : (
                      <img src={markSrc} alt="" className="cmp-noimg" />
                    )}
                  </span>
                  <span className="cmp-bar-main">
                    <span className="cmp-bar-top">
                      <strong>{r.name || '이름 없는 매물'}</strong>
                      <b>{activeCol.show(v, r)}</b>
                    </span>
                    <span className="cmp-bar-track">
                      <i style={{ width: `${pct}%` }} />
                    </span>
                  </span>
                </a>
              );
            })}
          </div>

          {/* Desktop: Full sortable matrix table */}
          <div className="cmp-table-wrap">
            <table className="cmp-table" id="cmp-table">
              <thead>
                <tr>
                  <th className="cmp-name-col" scope="col">
                    매물
                  </th>
                  {columns.map((c) => {
                    const on = c.key === sortKey;
                    return (
                      <th
                        key={c.key}
                        scope="col"
                        aria-sort={
                          on ? (sortDir === 'asc' ? 'ascending' : 'descending') : undefined
                        }
                      >
                        <button
                          type="button"
                          className={`cmp-sort${on ? ' is-on' : ''}`}
                          onClick={() => handleSort(c.key)}
                        >
                          {c.label}
                          {on ? arrow : ''}
                        </button>
                      </th>
                    );
                  })}
                </tr>
              </thead>
              <tbody>
                {rows.map(({ room: r, values }) => {
                  const photo = (r.photos && r.photos[0]) || r.photo;
                  const rank = getRoomRank(r, activeRooms, weights, referenceAddress);
                  return (
                    <tr key={r.id} onClick={() => navigate('detail', r.id)}>
                      <th className="cmp-name-col" scope="row">
                        <a
                          href={`?view=detail&id=${r.id}`}
                          className="cmp-room"
                          onClick={(e) => {
                            e.preventDefault();
                            e.stopPropagation();
                            navigate('detail', r.id);
                          }}
                        >
                          <span className="cmp-thumb">
                            {photo ? (
                              <img src={photo} alt="" referrerPolicy="no-referrer" />
                            ) : (
                              <img src={markSrc} alt="" className="cmp-noimg" />
                            )}
                          </span>
                          <span className="cmp-room-text">
                            <strong>{r.name || '이름 없는 매물'}</strong>
                            {rank > 0 && <span className="cmp-rank">{rank}위</span>}
                          </span>
                        </a>
                      </th>
                      {columns.map((c) => {
                        const v = values[c.key];
                        const isBest =
                          bestValues[c.key] !== undefined &&
                          v === bestValues[c.key];
                        return (
                          <td
                            key={c.key}
                            className={`${isBest ? 'is-best' : ''}${
                              c.key === 'score' ? ' cmp-score' : ''
                            }`.trim()}
                          >
                            {c.show(v, r)}
                          </td>
                        );
                      })}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </>
      )}
    </>
  );
}
