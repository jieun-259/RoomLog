/**
 * 홈 화면 (HomeView)
 * - 가장 가까운 방문 예정 배너, 상태별 필터 탭, 점수·거리 기준 설정 카드,
 *   목록/지도 전환 보기 및 추천순 정렬 매물 카드를 보여줍니다.
 */
import React, { useMemo, useState } from 'react';
import { NeighborhoodMap } from '../components/NeighborhoodMap';
import { DEFAULT_CHECK_ITEMS, WEIGHT_KEYS } from '../data/defaults';
import { useApp } from '../context/AppContext';
import type { HomeFilter, HomeSort } from '../types/room';
import { calcDistanceFromReference, REFERENCE_PRESETS } from '../utils/geo';
import {
  calcScoreParts,
  computeSortRankMap,
  getScoreTags,
  isRoomEvaluated,
  sortRoomsByMode,
} from '../utils/score';
import { formatPrice, formatVisitTime } from '../utils/storage';

// 홈 상단 '점수 기준' 요약 카드용 짧은 라벨
const COMPACT_SCORE_LABELS: Record<(typeof WEIGHT_KEYS)[number], string> = {
  price: '가격',
  dist: '거리',
  area: '면적',
  env: '상태',
};

// 오늘 날짜를 'YYYY-MM-DD' 형식 문자열로 반환
function getTodayKey(): string {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(
    now.getDate(),
  ).padStart(2, '0')}`;
}

// 방문일과 오늘 날짜의 차이(D-day) 라벨 계산
function getDdayLabel(dateStr: string, todayStr: string): { text: string; isToday: boolean } {
  if (dateStr === todayStr) return { text: '오늘', isToday: true };
  const [y1, m1, d1] = todayStr.split('-').map(Number);
  const [y2, m2, d2] = dateStr.split('-').map(Number);
  const diff = Math.round(
    (new Date(y2, m2 - 1, d2).getTime() - new Date(y1, m1 - 1, d1).getTime()) /
      (1000 * 60 * 60 * 24),
  );
  return { text: diff > 0 ? `D-${diff}` : `D+${Math.abs(diff)}`, isToday: false };
}

export function HomeView() {
  const {
    rooms,
    weights,
    customCheckItems,
    homeSort,
    setHomeSortMode,
    referenceAddress,
    setReferenceAddressValue,
    distanceGoodMin,
    setDistanceGoodMinValue,
    isDark,
    navigate,
  } = useApp();

  const [filter, setFilter] = useState<HomeFilter>('all');
  const [viewMode, setViewMode] = useState<'list' | 'map'>('list');
  const [refInput, setRefInput] = useState<string>(referenceAddress);
  const [distEditorOpen, setDistEditorOpen] = useState(false);

  const todayStr = useMemo(() => getTodayKey(), []);
  // 거래 진행 중인 매물과 거래완료 매물 분리
  const activeRooms = useMemo(() => rooms.filter((r) => !r.closed), [rooms]);
  const closedRooms = useMemo(() => rooms.filter((r) => r.closed), [rooms]);

  // 상단 필터 탭별 매물 개수 집계
  const counts = useMemo(() => {
    const done = activeRooms.filter(isRoomEvaluated).length;
    const pending = activeRooms.length - done;
    const liked = activeRooms.filter((r) => r.liked).length;
    return {
      all: activeRooms.length,
      done,
      pending,
      liked,
      closed: closedRooms.length,
    };
  }, [activeRooms, closedRooms]);

  // 오늘 이후 예정된 가장 빠른 방문 일정 1건 추출 (상단 배너용)
  const upcomingVisit = useMemo(() => {
    const candidates = activeRooms
      .filter((r) => r.visitDate && r.visitDate >= todayStr)
      .sort((a, b) =>
        `${a.visitDate}${a.visitTime || '99'}`.localeCompare(
          `${b.visitDate}${b.visitTime || '99'}`,
        ),
      );
    return candidates[0] || null;
  }, [activeRooms, todayStr]);

  const totalCheckCount = DEFAULT_CHECK_ITEMS.length + customCheckItems.length;

  // 현재 정렬 모드 기준 활성 매물 순위표 계산
  const rankMap = useMemo(
    () => computeSortRankMap(activeRooms, homeSort, weights, referenceAddress),
    [activeRooms, homeSort, referenceAddress, weights],
  );

  // 선택된 필터 탭과 정렬 기준에 맞춰 최종 표시할 매물 목록 계산
  const filteredRooms = useMemo(() => {
    if (filter === 'closed') {
      return sortRoomsByMode(
        closedRooms,
        homeSort,
        activeRooms.length ? activeRooms : closedRooms,
        weights,
        referenceAddress,
      );
    }
    let list = activeRooms;
    if (filter === 'done') {
      list = list.filter(isRoomEvaluated);
    } else if (filter === 'pending') {
      list = list.filter((r) => !isRoomEvaluated(r));
    } else if (filter === 'liked') {
      list = list.filter((r) => r.liked);
    }
    return sortRoomsByMode(list, homeSort, activeRooms, weights, referenceAddress);
  }, [activeRooms, closedRooms, filter, homeSort, referenceAddress, weights]);

  const handleApplyReference = () => {
    setReferenceAddressValue(refInput);
    setDistEditorOpen(false);
  };

  const filterButtons: { key: HomeFilter; label: string; count: number }[] = [
    { key: 'all', label: '전체', count: counts.all },
    { key: 'done', label: '평가 완료', count: counts.done },
    { key: 'pending', label: '평가 전', count: counts.pending },
    { key: 'liked', label: '찜', count: counts.liked },
    { key: 'closed', label: '거래완료', count: counts.closed },
  ];

  const markSrc = isDark ? './img/icon-mark-dark.svg' : './img/icon-mark.svg';

  return (
    <>
      {upcomingVisit && (
        <a
          href={`?view=detail&id=${upcomingVisit.id}`}
          className="upcoming-visit"
          onClick={(e) => {
            e.preventDefault();
            navigate('detail', upcomingVisit.id);
          }}
        >
          <span className="visit-thumb-slot">
            {upcomingVisit.photo ? (
              <img
                src={upcomingVisit.photo}
                alt=""
                className="visit-list-thumb"
                referrerPolicy="no-referrer"
              />
            ) : (
              <span className="visit-list-thumb is-empty">
                <img src={markSrc} alt="" />
              </span>
            )}
          </span>
          <span className="visit-info-box">
            <span className="visit-top">
              {(() => {
                const dday = getDdayLabel(upcomingVisit.visitDate!, todayStr);
                return (
                  <span className={`visit-dday${dday.isToday ? ' is-today' : ''}`}>
                    {dday.text}
                  </span>
                );
              })()}
              <span className="visit-caption">
                {Number(upcomingVisit.visitDate!.slice(5, 7))}월{' '}
                {Number(upcomingVisit.visitDate!.slice(8, 10))}일
                {upcomingVisit.visitTime ? ` ${formatVisitTime(upcomingVisit.visitTime)}` : ''} 방문
              </span>
            </span>
            <span className="visit-room-title">{upcomingVisit.name}</span>
            {upcomingVisit.address && (
              <span className="visit-address">{upcomingVisit.address}</span>
            )}
          </span>
        </a>
      )}

      <div className="filter-bar">
        <div className="filter-group" role="tablist" aria-label="매물 필터">
          {filterButtons.map((btn) => (
            <button
              key={btn.key}
              type="button"
              role="tab"
              aria-selected={filter === btn.key}
              className={`filter-btn${filter === btn.key ? ' is-active' : ''}`}
              onClick={() => setFilter(btn.key)}
            >
              {btn.label}
              <span className="filter-count" data-count={btn.key}>
                {btn.count}
              </span>
            </button>
          ))}
        </div>
      </div>

      <section className="basis-section" aria-label="평가 및 거리 기준">
        <div className="basis-grid">
          <div className="basis-card">
            <div className="basis-card-head">
              <span className="basis-card-label">점수 기준</span>
              <a
                href="?view=weights"
                className="basis-action-link"
                onClick={(e) => {
                  e.preventDefault();
                  navigate('weights');
                }}
              >
                변경
              </a>
            </div>
            <p className="basis-card-value">
              {WEIGHT_KEYS.map((k, idx) => (
                <React.Fragment key={k}>
                  {idx > 0 && (
                    <span className="basis-sep" aria-hidden="true">
                      {' '}
                      ·{' '}
                    </span>
                  )}
                  <span className="basis-metric">
                    {COMPACT_SCORE_LABELS[k]}
                    <b>{weights[k]}</b>
                  </span>
                </React.Fragment>
              ))}
            </p>
          </div>

          <div className="basis-card">
            <div className="basis-card-head">
              <span className="basis-card-label">거리 기준</span>
              <button
                type="button"
                className="basis-action-link"
                onClick={() => {
                  setRefInput(referenceAddress);
                  setDistEditorOpen((prev) => !prev);
                }}
              >
                {distEditorOpen ? '닫기' : '설정'}
              </button>
            </div>
            <p className="basis-card-value">
              <strong className="basis-ref-name">{referenceAddress || '직접 입력'}</strong>
              <span className="basis-sep" aria-hidden="true">
                {' '}
                ·{' '}
              </span>
              <span className="basis-dist-limit">{distanceGoodMin}분 이내</span>
            </p>
          </div>
        </div>

        {distEditorOpen && (
          <div className="dist-editor">
            <div className="dist-input-row">
              <input
                type="text"
                className="text-input"
                placeholder="기준 주소 (예: 숭실대입구역, 강남역)"
                value={refInput}
                onChange={(e) => setRefInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    handleApplyReference();
                  }
                }}
              />
              <button
                type="button"
                className="dist-apply-btn"
                onClick={handleApplyReference}
              >
                적용
              </button>
              {referenceAddress && (
                <button
                  type="button"
                  className="dist-clear-btn"
                  onClick={() => {
                    setRefInput('');
                    setReferenceAddressValue('');
                    setDistEditorOpen(false);
                  }}
                >
                  초기화
                </button>
              )}
            </div>

            <div className="dist-presets-row">
              {REFERENCE_PRESETS.map((p) => (
                <button
                  key={p.label}
                  type="button"
                  className={`dist-preset-chip${
                    referenceAddress === p.address ? ' is-active' : ''
                  }`}
                  onClick={() => {
                    setRefInput(p.address);
                    setReferenceAddressValue(p.address);
                  }}
                >
                  {p.label}
                </button>
              ))}
            </div>

            <div className="dist-threshold-row">
              <span>거리 좋음 기준</span>
              <div className="dist-threshold-btns">
                {[10, 15, 20, 30].map((min) => (
                  <button
                    key={min}
                    type="button"
                    className={`dist-preset-chip${distanceGoodMin === min ? ' is-active' : ''}`}
                    onClick={() => setDistanceGoodMinValue(min)}
                  >
                    {min}분 이내
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}
      </section>

      <div className="list-options">
        <div className="view-switch" role="tablist" aria-label="보기 방식">
          <button
            type="button"
            role="tab"
            aria-selected={viewMode === 'list'}
            className={`view-switch-btn${viewMode === 'list' ? ' is-active' : ''}`}
            onClick={() => setViewMode('list')}
          >
            목록
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={viewMode === 'map'}
            className={`view-switch-btn${viewMode === 'map' ? ' is-active' : ''}`}
            onClick={() => setViewMode('map')}
          >
            지도
          </button>
        </div>

        <a
          href="?view=compare"
          className="cmp-entry"
          onClick={(e) => {
            e.preventDefault();
            navigate('compare');
          }}
        >
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <rect x="3" y="4" width="18" height="16" rx="2.5" />
            <path d="M3 10h18M12 4v16" />
          </svg>
          매물 비교
        </a>

        <div className="sort-select-wrap">
          <label htmlFor="home-sort" className="sr-only">
            정렬 기준
          </label>
          <select
            id="home-sort"
            className="sort-select"
            value={homeSort}
            onChange={(e) => setHomeSortMode(e.target.value as HomeSort)}
          >
            <option value="score">추천순</option>
            <option value="visit">방문일순</option>
            <option value="price">가격 낮은순</option>
            <option value="dist">거리 가까운순</option>
            <option value="area">면적 넓은순</option>
            <option value="latest">최신순</option>
          </select>
        </div>
      </div>

      {viewMode === 'map' ? (
        <NeighborhoodMap
          rooms={filteredRooms}
          activeRooms={activeRooms}
          rankMap={rankMap}
          homeSort={homeSort}
        />
      ) : (
        <section className="room-list" aria-label="매물 목록">
          {!filteredRooms.length ? (
            <p className="room-empty-text">
              {filter === 'closed'
                ? '거래완료된 매물이 없어요.'
                : filter === 'liked'
                  ? '찜한 매물이 없어요.'
                  : filter === 'pending'
                    ? '모든 매물의 평가를 마쳤어요!'
                    : '등록된 매물이 없어요.'}
            </p>
          ) : (
            filteredRooms.map((room) => {
              const evaluated = isRoomEvaluated(room);
              const dist = calcDistanceFromReference(room, referenceAddress);
              const parts = evaluated
                ? calcScoreParts(room, activeRooms, weights, referenceAddress)
                : null;
              const rank = room.closed ? 0 : rankMap.get(room.id) || 0;
              const tags = parts
                ? getScoreTags(parts.item, dist.minutes, distanceGoodMin)
                : [];
              const checkedCount = Object.values(room.checklist || {}).filter(Boolean).length;
              const photo = (room.photos && room.photos[0]) || room.photo;

              const rankClass = [
                'rank-badge',
                rank === 1 ? 'is-first' : '',
                rank >= 1 && rank <= 3 ? `is-top is-top${rank}` : '',
              ]
                .filter(Boolean)
                .join(' ');

              return (
                <a
                  key={room.id}
                  href={`?view=detail&id=${room.id}`}
                  className={`room-card${room.closed ? ' is-closed' : ''}`}
                  onClick={(e) => {
                    e.preventDefault();
                    navigate('detail', room.id);
                  }}
                >
                  <div className={`room-thumb${photo ? '' : ' room-thumb-empty'}`}>
                    {photo ? (
                      <img src={photo} alt="" referrerPolicy="no-referrer" />
                    ) : (
                      <img src={markSrc} alt="" />
                    )}
                    {room.liked && <span className="card-heart" aria-label="찜한 매물" />}
                  </div>

                  <div className="room-card-body">
                    <div className="room-card-top">
                      {rank > 0 && <span className={rankClass}>{rank}위</span>}
                      <h2 className="room-name">{room.name || '이름 없는 매물'}</h2>
                    </div>
                    <p className="room-price">
                      {formatPrice(room)}
                      {room.fee ? ` · 관리비 ${room.fee}` : ''}
                      {dist.minutes > 0 &&
                        (referenceAddress
                          ? ` · ${dist.mode} ${dist.minutes}분(${dist.distanceKm}km)`
                          : ` · 도보 ${dist.minutes}분`)}
                      {homeSort === 'visit' && room.visitDate && ` · 방문 ${room.visitDate.slice(5)}`}
                    </p>
                  </div>

                  <div className={`room-score-box${!room.closed && !evaluated ? ' has-rate-btn' : ''}`}>
                    {room.closed ? (
                      <span className="room-score is-closed">거래완료</span>
                    ) : evaluated && parts ? (
                      <span className="room-score">{parts.total}점</span>
                    ) : (
                      <>
                        <span className="room-score is-pending">평가 전</span>
                        <button
                          type="button"
                          className="card-rate-btn"
                          onClick={(e) => {
                            e.preventDefault();
                            e.stopPropagation();
                            navigate('memo', room.id);
                          }}
                        >
                          별점 주기
                        </button>
                      </>
                    )}
                  </div>

                  <div className="card-tags">
                    {evaluated ? (
                      tags.map((t, idx) => (
                        <React.Fragment key={idx}>
                          {idx > 0 && (
                            <span className="meta-sep" aria-hidden="true">
                              ·
                            </span>
                          )}
                          <span
                            className={`card-tag${
                              t.type === 'good' ? ' is-good' : t.type === 'bad' ? ' is-bad' : ''
                            }`}
                          >
                            {t.text}
                          </span>
                        </React.Fragment>
                      ))
                    ) : (
                      <>
                        <span className="card-tag is-progress tabular-nums">
                          체크 {checkedCount}/{totalCheckCount}개
                        </span>
                        <span className="meta-sep" aria-hidden="true">
                          ·
                        </span>
                        <span className="card-tag is-todo">별점 미입력</span>
                      </>
                    )}
                  </div>
                </a>
              );
            })
          )}
        </section>
      )}

      <a
        href="?view=register"
        className="fab-add"
        aria-label="매물 등록"
        onClick={(e) => {
          e.preventDefault();
          navigate('register');
        }}
      >
        <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" aria-hidden="true">
          <path d="M12 5v14M5 12h14" />
        </svg>
      </a>
    </>
  );
}
