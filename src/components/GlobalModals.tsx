/**
 * 전역 모달 모음 컴포넌트 (GlobalModals)
 * - 빠른 검색(Spotlight), 매물 선택기, 1:1 비교 모달, 전체화면 사진 뷰어, 매물 요약, 확인창을 관리합니다.
 */
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useApp } from '../context/AppContext';
import type { Room } from '../types/room';
import { calcDistanceFromReference } from '../utils/geo';
import { calcScoreParts, getRoomRank, isRoomEvaluated } from '../utils/score';
import {
  calcActiveStarAverage,
  formatManwon,
  formatPrice,
  formatVisitTime,
  hasStarRating,
  isJeonse,
  monthlyCost,
} from '../utils/storage';

/* =========================================================
   1. 빠른 매물 검색 모달 (Ctrl+K / ⌘K)
   ========================================================= */
function SpotlightModal() {
  const { spotlightOpen, closeSpotlight, rooms, navigate } = useApp();
  const [query, setQuery] = useState('');
  const [activeIdx, setActiveIdx] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  const results = useMemo(() => {
    const q = query.trim();
    if (q) {
      return rooms.filter((r) => [r.name, r.address].join(' ').includes(q));
    }
    const d = new Date();
    const today = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    return rooms
      .filter((r) => !r.closed && r.visitDate && r.visitDate >= today)
      .sort((a, b) => (a.visitDate || '').localeCompare(b.visitDate || ''))
      .slice(0, 5);
  }, [query, rooms]);

  useEffect(() => {
    if (spotlightOpen) {
      setQuery('');
      setActiveIdx(0);
      document.documentElement.classList.add('spot-open');
      const t = window.setTimeout(() => inputRef.current?.focus(), 30);
      return () => {
        window.clearTimeout(t);
        document.documentElement.classList.remove('spot-open');
      };
    }
  }, [spotlightOpen]);

  useEffect(() => {
    if (!spotlightOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        closeSpotlight();
      } else if (e.key === 'ArrowDown' && results.length) {
        e.preventDefault();
        setActiveIdx((prev) => (prev + 1) % results.length);
      } else if (e.key === 'ArrowUp' && results.length) {
        e.preventDefault();
        setActiveIdx((prev) => (prev - 1 + results.length) % results.length);
      } else if (e.key === 'Enter' && results[activeIdx]) {
        e.preventDefault();
        closeSpotlight();
        navigate('detail', results[activeIdx].id);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [activeIdx, closeSpotlight, navigate, results, spotlightOpen]);

  if (!spotlightOpen) return null;

  return (
    <div
      className="spot-dim"
      onClick={(e) => {
        if (e.target === e.currentTarget) closeSpotlight();
      }}
    >
      <div className="spot" role="dialog" aria-modal="true" aria-label="매물 검색">
        <div className="spot-input-row">
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true">
            <circle cx="11" cy="11" r="6.5" />
            <path d="M16 16l4 4" />
          </svg>
          <input
            ref={inputRef}
            type="text"
            className="spot-input"
            placeholder="매물 이름, 주소로 검색"
            aria-label="검색어"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setActiveIdx(0);
            }}
          />
          <button type="button" className="spot-esc" onClick={closeSpotlight}>
            esc
          </button>
        </div>
        <div className="spot-results" role="listbox">
          <div className="spot-section">
            {query.trim() ? `매물 ${results.length}개` : '다가오는 방문'}
          </div>
          {!results.length ? (
            <p className="spot-none">'{query.trim()}'에 맞는 매물이 없어요.</p>
          ) : (
            results.map((room, i) => {
              const status = room.closed
                ? '거래완료'
                : hasStarRating(room)
                  ? '평가 완료'
                  : '평가 전';
              return (
                <a
                  key={room.id}
                  href={`?view=detail&id=${room.id}`}
                  className={`spot-row${i === activeIdx ? ' is-active' : ''}`}
                  role="option"
                  aria-selected={i === activeIdx}
                  onMouseEnter={() => setActiveIdx(i)}
                  onClick={(e) => {
                    e.preventDefault();
                    closeSpotlight();
                    navigate('detail', room.id);
                  }}
                >
                  <span className="spot-thumb">
                    {room.photo && <img src={room.photo} alt="" referrerPolicy="no-referrer" />}
                  </span>
                  <span className="spot-text">
                    <strong>{room.name || '이름 없는 매물'}</strong>
                    <span>{room.address || ''}</span>
                  </span>
                  <span className="spot-meta">{status}</span>
                </a>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}

/* =========================================================
   2. 카드형 매물 선택 모달 (체크리스트/메모/비교 대상 선택용)
   ========================================================= */
function RoomPickerModal() {
  const { roomPickerOpts, closeRoomPicker, rooms } = useApp();
  const [search, setSearch] = useState('');

  useEffect(() => {
    if (roomPickerOpts) setSearch('');
  }, [roomPickerOpts]);

  useEffect(() => {
    if (!roomPickerOpts) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closeRoomPicker();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [closeRoomPicker, roomPickerOpts]);

  if (!roomPickerOpts) return null;

  const q = search.trim();
  const shown = rooms.filter((room) => {
    if (roomPickerOpts.hideClosed && room.closed) return false;
    return !q || [room.name, room.address].join(' ').includes(q);
  });

  return (
    <div
      className="room-picker-dim"
      id="room-picker-layer"
      onClick={(e) => {
        if (e.target === e.currentTarget) closeRoomPicker();
      }}
    >
      <div className="room-picker" role="dialog" aria-modal="true" aria-label={roomPickerOpts.title || '매물 고르기'}>
        <div className="room-picker-head">
          <strong>{roomPickerOpts.title || '매물 고르기'}</strong>
          <button type="button" className="room-picker-close" aria-label="닫기" onClick={closeRoomPicker}>
            ×
          </button>
        </div>

        <div className="picker-search">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true">
            <circle cx="11" cy="11" r="6.5" />
            <path d="M16 16l4 4" />
          </svg>
          <input
            type="text"
            className="picker-search-input"
            placeholder="매물 이름, 주소로 검색"
            aria-label="매물 검색"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>

        <div className="room-picker-grid">
          {!shown.length ? (
            <p className="picker-none">'{q}'에 맞는 매물이 없어요.</p>
          ) : (
            shown.map((room) => {
              const isCurrent =
                roomPickerOpts.currentId !== undefined &&
                roomPickerOpts.currentId !== null &&
                String(room.id) === String(roomPickerOpts.currentId);
              const isDisabled =
                roomPickerOpts.disabledId !== undefined &&
                roomPickerOpts.disabledId !== null &&
                String(room.id) === String(roomPickerOpts.disabledId);

              const badgeClass = room.closed
                ? 'rp-badge is-closed'
                : hasStarRating(room)
                  ? 'rp-badge is-done'
                  : 'rp-badge is-todo';
              const badgeLabel = room.closed
                ? '거래완료'
                : hasStarRating(room)
                  ? '평가 완료'
                  : '평가 전';
              const dateLabel = room.visitDate
                ? `${Number(room.visitDate.slice(5, 7))}월 ${Number(room.visitDate.slice(8, 10))}일 방문`
                : '방문일 없음';

              return (
                <button
                  key={room.id}
                  type="button"
                  disabled={isDisabled}
                  aria-disabled={isDisabled}
                  className={`room-picker-card${isCurrent ? ' is-current' : ''}${isDisabled ? ' is-disabled' : ''}`}
                  onClick={() => {
                    if (isDisabled) return;
                    const cb = roomPickerOpts.onPick;
                    closeRoomPicker();
                    cb(room.id);
                  }}
                >
                  <span className="rp-photo">
                    {room.photo && <img src={room.photo} alt="" referrerPolicy="no-referrer" />}
                    <span className={badgeClass}>{badgeLabel}</span>
                  </span>
                  <span className="rp-body">
                    <strong>{room.name || '이름 없는 매물'}</strong>
                    <span>{formatPrice(room).replace('보증금 ', '').replace(' / 월세 ', ' / ')}</span>
                    <span>{dateLabel}</span>
                  </span>
                  {isDisabled && (
                    <span className="rp-disabled-text">
                      {roomPickerOpts.disabledText || '고를 수 없어요'}
                    </span>
                  )}
                </button>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}

/* =========================================================
   3. 두 매물 1:1 빠른 비교 모달
   ========================================================= */
function CompareModal() {
  const {
    compareModalIds,
    closeCompareModal,
    findRoom,
    rooms,
    weights,
    referenceAddress,
    isDark,
    openRoomPicker,
    updateCompareSlot,
    navigate,
    roomPickerOpts,
  } = useApp();

  useEffect(() => {
    if (!compareModalIds) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !roomPickerOpts) {
        closeCompareModal();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [closeCompareModal, compareModalIds, roomPickerOpts]);

  if (!compareModalIds) return null;

  const roomA = findRoom(compareModalIds[0]);
  const roomB = findRoom(compareModalIds[1]);
  if (!roomA || !roomB) return null;

  const activeRooms = rooms.filter((r) => !r.closed);
  const pair: [Room, Room] = [roomA, roomB];

  const scoreOf = (r: Room) =>
    !r.closed && isRoomEvaluated(r)
      ? calcScoreParts(r, activeRooms, weights, referenceAddress).total
      : 0;

  const rows: {
    label: string;
    val: (r: Room) => number;
    show: (v: number, r: Room) => string;
    better?: 'low' | 'high';
    zeroOk?: boolean;
  }[] = [
    {
      label: '종합점수',
      val: scoreOf,
      show: (v, r) => (r.closed ? '거래완료' : isRoomEvaluated(r) ? `${v}점` : '평가 전'),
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
  const computedRows = rows.map((row) => {
    const v0 = row.val(pair[0]);
    const v1 = row.val(pair[1]);
    let win = -1;
    const hasBoth = row.zeroOk || (v0 !== 0 && v1 !== 0);
    if (row.better && hasBoth && v0 !== v1) {
      win = row.better === 'low' ? (v0 < v1 ? 0 : 1) : v0 > v1 ? 0 : 1;
      wins[win] += 1;
    }
    return { row, v0, v1, win };
  });

  const handleChangeSlot = (slot: 0 | 1) => {
    const other = slot === 0 ? 1 : 0;
    openRoomPicker({
      title: '비교할 매물 고르기',
      currentId: pair[slot].id,
      disabledId: pair[other].id,
      disabledText: '비교 중인 매물',
      hideClosed: true,
      onPick: (pickedId) => updateCompareSlot(slot, pickedId),
    });
  };

  return (
    <div
      className="room-picker-dim"
      id="compare-panel"
      onClick={(e) => {
        if (e.target === e.currentTarget) closeCompareModal();
      }}
    >
      <div className="room-picker compare-panel" role="dialog" aria-modal="true" aria-label="매물 비교">
        <div className="room-picker-head">
          <strong>매물 비교</strong>
          <button type="button" className="room-picker-close" aria-label="닫기" onClick={closeCompareModal}>
            ×
          </button>
        </div>

        <div className="compare-body">
          <div className="compare-heads">
            {pair.map((room, slot) => {
              const photo = (room.photos && room.photos[0]) || room.photo;
              const rank = getRoomRank(room, activeRooms, weights, referenceAddress);
              return (
                <div key={`${slot}-${room.id}`} className="compare-head">
                  <div className="compare-photo">
                    {photo ? (
                      <img src={photo} alt="" referrerPolicy="no-referrer" />
                    ) : (
                      <img
                        src={isDark ? './img/icon-mark-dark.svg' : './img/icon-mark.svg'}
                        alt=""
                        className="compare-noimg"
                      />
                    )}
                    {rank > 0 && <span className="compare-rank">{rank}위</span>}
                    <a
                      className="compare-link"
                      href={`?view=detail&id=${room.id}`}
                      aria-label={`${room.name} 상세 보기`}
                      onClick={(e) => {
                        e.preventDefault();
                        closeCompareModal();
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
                    onClick={() => handleChangeSlot(slot as 0 | 1)}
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
            <span className={wins[0] > wins[1] ? 'is-lead' : ''}>
              <b>{wins[0]}</b>개 항목 우세
            </span>
            <span className="compare-tally-mid">VS</span>
            <span className={wins[1] > wins[0] ? 'is-lead' : ''}>
              <b>{wins[1]}</b>개 항목 우세
            </span>
          </div>

          <div className="compare-table">
            {computedRows.map(({ row, v0, v1, win }) => (
              <div key={row.label} className="compare-row">
                <span className={`compare-val${win === 0 ? ' is-better' : ''}`}>
                  {row.show(v0, pair[0])}
                </span>
                <span className="compare-label">{row.label}</span>
                <span className={`compare-val${win === 1 ? ' is-better' : ''}`}>
                  {row.show(v1, pair[1])}
                </span>
              </div>
            ))}
          </div>

          <a
            className="btn-primary compare-all-btn"
            href="?view=compare"
            onClick={(e) => {
              e.preventDefault();
              closeCompareModal();
              navigate('compare');
            }}
          >
            전체 매물 비교 보기
          </a>
        </div>
      </div>
    </div>
  );
}

/* =========================================================
   4. 전체 화면 사진 확대/슬라이드 뷰어 모달
   ========================================================= */
function PhotoViewerModal() {
  const { photoViewer, closePhotoViewer } = useApp();
  const [index, setIndex] = useState(0);
  const trackRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!photoViewer) return;
    setIndex(photoViewer.startIndex);
    document.documentElement.classList.add('viewer-open');
    const t = window.setTimeout(() => {
      const track = trackRef.current;
      if (track) {
        track.scrollLeft = track.clientWidth * photoViewer.startIndex;
      }
    }, 0);
    return () => {
      window.clearTimeout(t);
      document.documentElement.classList.remove('viewer-open');
    };
  }, [photoViewer]);

  useEffect(() => {
    if (!photoViewer) return;
    const move = (step: number) => {
      const track = trackRef.current;
      if (!track) return;
      const next = Math.max(0, Math.min(photoViewer.photos.length - 1, index + step));
      setIndex(next);
      track.scrollTo({ left: track.clientWidth * next, behavior: 'smooth' });
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closePhotoViewer();
      else if (e.key === 'ArrowLeft') move(-1);
      else if (e.key === 'ArrowRight') move(1);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [closePhotoViewer, index, photoViewer]);

  if (!photoViewer) return null;

  const { photos, title } = photoViewer;

  const moveTo = (targetIndex: number) => {
    const track = trackRef.current;
    const clamped = Math.max(0, Math.min(photos.length - 1, targetIndex));
    setIndex(clamped);
    if (track) {
      track.scrollTo({ left: track.clientWidth * clamped, behavior: 'smooth' });
    }
  };

  return (
    <div
      className="room-picker-dim photo-viewer"
      onClick={(e) => {
        if (e.target === e.currentTarget) closePhotoViewer();
      }}
    >
      <div className="room-picker pv-box" role="dialog" aria-modal="true" aria-label="사진 크게 보기">
        <div className="room-picker-head">
          <strong>
            {title || '사진'}{' '}
            <span className="pv-count">
              {index + 1} / {photos.length}
            </span>
          </strong>
          <button
            type="button"
            className="room-picker-close pv-close"
            aria-label="닫기"
            onClick={closePhotoViewer}
          >
            ×
          </button>
        </div>

        <div className="pv-stage">
          <div
            ref={trackRef}
            className="pv-track"
            onScroll={() => {
              const track = trackRef.current;
              if (track && track.clientWidth > 0) {
                setIndex(Math.round(track.scrollLeft / track.clientWidth));
              }
            }}
          >
            {photos.map((src, i) => (
              <div key={i} className="pv-slide">
                <img src={src} alt={`${i + 1}번째 사진`} referrerPolicy="no-referrer" />
              </div>
            ))}
          </div>

          {photos.length > 1 && (
            <>
              <button
                type="button"
                className="pv-nav pv-prev"
                aria-label="이전 사진"
                hidden={index === 0}
                onClick={() => moveTo(index - 1)}
              >
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <polyline points="15 18 9 12 15 6" />
                </svg>
              </button>
              <button
                type="button"
                className="pv-nav pv-next"
                aria-label="다음 사진"
                hidden={index === photos.length - 1}
                onClick={() => moveTo(index + 1)}
              >
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <polyline points="9 18 15 12 9 6" />
                </svg>
              </button>
            </>
          )}
        </div>

        {photos.length > 1 && (
          <div className="pv-thumbs">
            {photos.map((src, i) => (
              <button
                key={i}
                type="button"
                className={`pv-thumb${i === index ? ' is-current' : ''}`}
                aria-label={`${i + 1}번째 사진 보기`}
                onClick={() => moveTo(i)}
              >
                <img src={src} alt="" referrerPolicy="no-referrer" />
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

/* =========================================================
   5. 매물 정보 요약 팝업 모달 (체크리스트·메모 화면에서 바로 확인)
   ========================================================= */
function RoomInfoModal() {
  const { roomInfoId, closeRoomInfo, findRoom, navigate, referenceAddress } = useApp();

  useEffect(() => {
    if (roomInfoId === null) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closeRoomInfo();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [closeRoomInfo, roomInfoId]);

  if (roomInfoId === null) return null;
  const room = findRoom(roomInfoId);
  if (!room) return null;

  const area = room.area ? `${room.area}㎡ (약 ${(room.area / 3.3058).toFixed(1)}평)` : '';
  const floor = room.floor
    ? `${room.floor}층${room.totalFloor ? ` / 전체 ${room.totalFloor}층` : ''}`
    : '';
  const roomCount = [room.rooms ? `방 ${room.rooms}` : '', room.baths ? `욕실 ${room.baths}` : '']
    .filter(Boolean)
    .join(', ');
  const visit = room.visitDate
    ? `${room.visitDate}${room.visitTime ? ` ${formatVisitTime(room.visitTime)}` : ''}`
    : '';

  const dist = calcDistanceFromReference(room, referenceAddress);
  const distText = dist.minutes
    ? dist.fromReference
      ? `${dist.mode} ${dist.minutes}분 (${dist.distanceKm}km)`
      : `도보 ${dist.minutes}분`
    : '';

  const rows: [string, string][] = [
    ['가격', formatPrice(room) + (room.fee ? ` · 관리비 ${room.fee}` : '')],
    ['면적', area],
    ['층수', floor],
    ['방 구성', roomCount],
    ['이동 거리', distText],
    ['방문 일시', visit],
    ['중개사', [room.agent, room.phone].filter(Boolean).join(' · ')],
    ['특징', room.feature || ''],
  ].filter((r): r is [string, string] => Boolean(r[1]));

  return (
    <div
      className="room-picker-dim"
      id="room-info"
      onClick={(e) => {
        if (e.target === e.currentTarget) closeRoomInfo();
      }}
    >
      <div className="room-picker room-info" role="dialog" aria-modal="true" aria-label="매물 정보">
        <div className="room-picker-head">
          <strong>{room.name || '이름 없는 매물'}</strong>
          <button type="button" className="room-picker-close" aria-label="닫기" onClick={closeRoomInfo}>
            ×
          </button>
        </div>
        {room.photo && (
          <img className="room-info-photo" src={room.photo} alt="" referrerPolicy="no-referrer" />
        )}
        <dl className="room-info-list">
          {rows.map(([label, val]) => (
            <React.Fragment key={label}>
              <dt>{label}</dt>
              <dd>{val}</dd>
            </React.Fragment>
          ))}
        </dl>
        <a
          className="btn-primary room-info-go"
          href={`?view=detail&id=${room.id}`}
          onClick={(e) => {
            e.preventDefault();
            closeRoomInfo();
            navigate('detail', room.id);
          }}
        >
          상세 보기
        </a>
      </div>
    </div>
  );
}

/* =========================================================
   6. 삭제·초기화 등 중요 작업 확인 다이얼로그
   ========================================================= */
function ConfirmModal() {
  const { confirmState, closeConfirm } = useApp();

  useEffect(() => {
    if (!confirmState) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closeConfirm();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [closeConfirm, confirmState]);

  if (!confirmState) return null;

  return (
    <div
      className="modal-dim"
      id="confirm-dialog"
      onClick={(e) => {
        if (e.target === e.currentTarget) closeConfirm();
      }}
    >
      <div className="modal" role="alertdialog" aria-modal="true" aria-labelledby="confirm-title">
        <h2 className="modal-title" id="confirm-title">
          {confirmState.title}
        </h2>
        <p className="modal-desc">{confirmState.desc}</p>
        {confirmState.warn && <p className="modal-warn">{confirmState.warn}</p>}
        <div className="modal-actions">
          <button type="button" className="btn-outline" onClick={closeConfirm}>
            {confirmState.cancelLabel || '아니오'}
          </button>
          <button
            type="button"
            className={confirmState.danger ? 'modal-danger-btn' : 'btn-primary'}
            onClick={() => {
              const fn = confirmState.onConfirm;
              closeConfirm();
              fn();
            }}
          >
            {confirmState.confirmLabel || '예'}
          </button>
        </div>
      </div>
    </div>
  );
}

export function GlobalModals() {
  return (
    <>
      <SpotlightModal />
      <RoomPickerModal />
      <CompareModal />
      <PhotoViewerModal />
      <RoomInfoModal />
      <ConfirmModal />
    </>
  );
}
