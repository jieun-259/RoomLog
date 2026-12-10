/**
 * 매물 상세 화면 (DetailView)
 * - 사진 슬라이드(확대 뷰어 연동), 순위/종합점수/지도 링크, 찜·거래완료·비교 버튼,
 *   기본 정보 표, 체크리스트 진행률, 별점·현장 메모 요약을 보여줍니다.
 */
import React from 'react';
import { CHECK_GROUPS, STAR_CATEGORIES } from '../data/defaults';
import { useApp } from '../context/AppContext';
import { calcDistanceFromReference } from '../utils/geo';
import { calcScoreParts, getRoomRank, getScoreTags, isRoomEvaluated } from '../utils/score';
import { formatManwon, formatVisitTime, isJeonse } from '../utils/storage';

export function DetailView() {
  const {
    route,
    rooms,
    findRoom,
    weights,
    referenceAddress,
    distanceGoodMin,
    customCheckItems,
    isDark,
    navigate,
    toggleLike,
    toggleClosed,
    openPhotoViewer,
    startCompareWith,
  } = useApp();

  const room = findRoom(route.id);
  if (!room) {
    return (
      <p className="room-empty-text">
        매물을 찾지 못했어요.{' '}
        <a
          href="./"
          onClick={(e) => {
            e.preventDefault();
            navigate('home');
          }}
        >
          홈으로
        </a>
      </p>
    );
  }

  const activeRooms = rooms.filter((r) => !r.closed);
  const evaluated = !room.closed && isRoomEvaluated(room);
  const parts = evaluated ? calcScoreParts(room, activeRooms, weights, referenceAddress) : null;
  const rank = !room.closed ? getRoomRank(room, activeRooms, weights, referenceAddress) : 0;
  const distInfo = calcDistanceFromReference(room, referenceAddress);
  const tags = parts ? getScoreTags(parts.item, distInfo.minutes, distanceGoodMin) : [];

  const photos =
    Array.isArray(room.photos) && room.photos.length
      ? room.photos
      : room.photo
        ? [room.photo]
        : [];

  // 기본 정보 카드에 표시할 항목별 문자열 정리 (값이 없는 항목은 제외)
  const fee = Number(room.fee) || 0;
  let feeText = fee ? `${fee}만원` : '없음';
  if (Array.isArray(room.feeItems) && room.feeItems.length) {
    feeText += ` (${room.feeItems.join(', ')} 포함)`;
  }

  let floorText = room.floor ? `${room.floor}층` : '';
  if (room.totalFloor) {
    floorText += `${floorText ? ' / ' : ''}전체 ${room.totalFloor}층`;
  }

  const roomText = [
    room.rooms ? `방 ${room.rooms}개` : '',
    room.baths ? `욕실 ${room.baths}개` : '',
  ]
    .filter(Boolean)
    .join(', ');

  let moveText = room.moveNow ? '즉시 입주' : room.moveIn || '';
  if (room.moveNego) {
    moveText += moveText ? ' (협의 가능)' : '협의 가능';
  }

  const areaText = room.area
    ? `${room.area}㎡ (약 ${(room.area / 3.3058).toFixed(1)}평)`
    : '';

  const known = (v?: string) => (v && v !== '미확인' ? v : '');
  const petVal = known(room.pet);
  const parkVal = known(room.parking);

  const infoRows: { label: string; value: string; isAgent?: boolean; isWide?: boolean }[] = [
    {
      label: isJeonse(room) ? '전세금' : '보증금 / 월세',
      value: isJeonse(room)
        ? `${formatManwon(room.deposit)}만원`
        : `${formatManwon(room.deposit)} / ${Number(room.rent) || 0}만원`,
    },
    { label: '관리비', value: feeText },
    { label: '전용면적', value: areaText },
    { label: '방 구성', value: roomText },
    { label: '층수', value: floorText },
    { label: '연식', value: room.age ? `${room.age}년차` : '' },
    { label: '방향', value: known(room.direction) ? `${known(room.direction)}향` : '' },
    { label: '반려동물', value: petVal === 'O' ? '가능' : petVal === 'X' ? '불가' : '' },
    { label: '주차', value: parkVal === 'O' ? '가능' : parkVal === 'X' ? '불가' : '' },
    { label: '입주 가능일', value: moveText },
    {
      label: distInfo.fromReference ? '기준 거리' : '이동 시간',
      value: distInfo.minutes
        ? distInfo.fromReference
          ? `${distInfo.mode} ${distInfo.minutes}분 (${distInfo.distanceKm}km)`
          : `${distInfo.minutes}분`
        : '',
    },
    {
      label: '방문 일시',
      value: room.visitDate
        ? `${room.visitDate}${room.visitTime ? ` ${formatVisitTime(room.visitTime)}` : ''}`
        : '',
    },
    { label: '중개사', value: room.agent || room.phone ? 'agent' : '', isAgent: true },
    { label: '계약 안전', value: room.safety || '', isWide: true },
    { label: '특징', value: room.feature || '', isWide: true },
    { label: '기타', value: room.etc || '', isWide: true },
  ].filter((r) => Boolean(r.value));

  // 체크리스트 단계별 완료율 및 아직 확인하지 않은 항목 추출
  const checkGroups = customCheckItems.length
    ? [...CHECK_GROUPS, { title: '기타', items: customCheckItems }]
    : CHECK_GROUPS;
  const checkedMap = room.checklist || {};
  let totalCheck = 0;
  let doneCheck = 0;
  const nextItems: string[] = [];
  const groupStats = checkGroups.map((g) => {
    const done = g.items.filter((item) => checkedMap[item]).length;
    g.items.forEach((item) => {
      if (!checkedMap[item]) nextItems.push(item);
    });
    totalCheck += g.items.length;
    doneCheck += done;
    return {
      title: g.title,
      done,
      total: g.items.length,
      percent: g.items.length ? Math.round((done / g.items.length) * 100) : 0,
    };
  });
  const totalCheckPercent = totalCheck ? Math.round((doneCheck / totalCheck) * 100) : 0;

  // 현장 별점 4개 항목 및 평균 점수 집계
  const starsMap = room.stars || {};
  const starValues = STAR_CATEGORIES.map((name) => ({
    name,
    value: Number(starsMap[name]) || 0,
  }));
  const ratedValues = starValues.filter((s) => s.value > 0);
  const starAvg = ratedValues.length
    ? ratedValues.reduce((acc, s) => acc + s.value, 0) / ratedValues.length
    : 0;

  const rankClass = [
    'rank-badge',
    rank === 1 ? 'is-first' : '',
    rank >= 1 && rank <= 3 ? `is-top is-top${rank}` : '',
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <>
      <div className="detail-main">
        <div className="detail-photos" id="detail-photos">
          {!photos.length ? (
            <div className="detail-no-photo">
              <img src={isDark ? './img/icon-mark-dark.svg' : './img/icon-mark.svg'} alt="" />
              <span>등록된 사진이 없어요</span>
            </div>
          ) : (
            <div className="photo-track">
              {photos.map((src, i) => (
                <div
                  key={i}
                  className="photo-slide is-zoomable"
                  onClick={() => openPhotoViewer(photos, i, room.name)}
                >
                  <img src={src} alt={`${i + 1}번째 사진`} referrerPolicy="no-referrer" />
                  <span className="photo-pos">
                    {i + 1} / {photos.length}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="detail-head">
          <div className="detail-head-text">
            {rank > 0 && (
              <span className={rankClass} id="detail-rank">
                {rank}위
              </span>
            )}
            <h2 className="detail-name" id="detail-name">
              {room.name || '이름 없는 매물'}
            </h2>
            {room.address && (
              <p className="detail-address" id="detail-address">
                {room.address}
              </p>
            )}
            {room.address && (
              <div className="map-links" id="map-links">
                <a
                  id="map-naver"
                  href={`https://map.naver.com/p/search/${encodeURIComponent(room.address)}`}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  네이버 지도
                </a>
                <a
                  id="map-kakao"
                  href={`https://map.kakao.com/link/search/${encodeURIComponent(room.address)}`}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  카카오맵
                </a>
              </div>
            )}
          </div>

          <div className="detail-score" id="detail-score">
            {room.closed ? (
              <span className="room-score is-closed">거래완료</span>
            ) : evaluated && parts ? (
              <>
                <strong>{parts.total}</strong>점
              </>
            ) : (
              <>
                <span className="room-score is-pending">평가 전</span>
                <a
                  href={`?view=memo&id=${room.id}`}
                  className="pending-hint"
                  onClick={(e) => {
                    e.preventDefault();
                    navigate('memo', room.id);
                  }}
                >
                  별점 주기 →
                </a>
              </>
            )}
          </div>
        </div>

        {evaluated && tags.length > 0 && (
          <div id="detail-tags">
            <div className="card-tags">
              {tags.map((t, idx) => (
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
              ))}
            </div>
          </div>
        )}

        <div className="detail-actions">
          <button
            type="button"
            id="like-btn"
            className={`detail-action-btn${room.liked ? ' is-on' : ''}`}
            aria-pressed={Boolean(room.liked)}
            onClick={() => toggleLike(room.id)}
          >
            <span className="heart-icon" aria-hidden="true" />
            <span className="like-text">{room.liked ? '찜한 매물' : '찜하기'}</span>
          </button>

          <button
            type="button"
            id="closed-btn"
            className={`detail-action-btn${room.closed ? ' is-on' : ''}`}
            aria-pressed={Boolean(room.closed)}
            onClick={() => toggleClosed(room.id)}
          >
            {room.closed ? '거래완료 취소' : '거래완료 처리'}
          </button>

          {!room.closed && (
            <button
              type="button"
              className="detail-action-btn detail-compare-btn"
              onClick={() => startCompareWith(room.id)}
            >
              다른 매물과 비교
            </button>
          )}
        </div>
      </div>

      <div className="detail-side">
        <section className="detail-section">
          <h3 className="detail-section-title">기본 정보</h3>
          <dl className="detail-info" id="detail-info">
            {infoRows.map((row) => (
              <div
                key={row.label}
                className={`detail-info-item${row.isWide ? ' is-wide' : ''}`}
              >
                <dt>{row.label}</dt>
                <dd>
                  {row.isAgent ? (
                    <>
                      {room.agent && <span className="detail-agent-name">{room.agent}</span>}
                      {room.phone && (
                        <>
                          <span className="detail-phone-text">{room.phone}</span>
                          <a
                            className="detail-call"
                            href={`tel:${String(room.phone).replace(/[^0-9+]/g, '')}`}
                            aria-label={`${room.agent ? `${room.agent} ` : ''}${room.phone} 전화 걸기`}
                          >
                            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                              <path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1.9.4 1.8.7 2.7a2 2 0 0 1-.5 2.1L8 9.8a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.7.7a2 2 0 0 1 1.7 2z" />
                            </svg>
                            전화
                          </a>
                        </>
                      )}
                    </>
                  ) : (
                    row.value
                  )}
                </dd>
              </div>
            ))}
          </dl>
        </section>

        <section className="detail-section">
          <div className="detail-section-head">
            <h3 className="detail-section-title">현장 체크리스트</h3>
            <a
              id="detail-check-link"
              href={`?view=checklist&id=${room.id}`}
              className="detail-more-link"
              onClick={(e) => {
                e.preventDefault();
                navigate('checklist', room.id);
              }}
            >
              체크하기
            </a>
          </div>
          <div id="detail-checks">
            <div className="cs-top">
              <strong>{totalCheckPercent}%</strong>
              <span>
                {totalCheck}개 중 {doneCheck}개 확인
              </span>
            </div>
            <div className="cs-rows">
              {groupStats.map((g) => (
                <div key={g.title} className="cs-row">
                  <span className="cs-name">{g.title}</span>
                  <span className="cs-bar">
                    <span style={{ width: `${g.percent}%` }} />
                  </span>
                  <span className="cs-num">
                    {g.done}/{g.total}
                  </span>
                </div>
              ))}
            </div>
            {nextItems.length > 0 ? (
              <div className="cs-next">
                <span className="cs-next-title">다음에 확인할 것</span>
                {nextItems.slice(0, 3).map((item) => (
                  <span key={item} className="cs-next-item">
                    {item}
                  </span>
                ))}
                {nextItems.length > 3 && (
                  <span className="cs-next-more">외 {nextItems.length - 3}개</span>
                )}
              </div>
            ) : (
              <div className="cs-next is-done">모든 항목을 확인했어요</div>
            )}
          </div>
        </section>

        <section className="detail-section">
          <div className="detail-section-head">
            <h3 className="detail-section-title">별점과 현장 메모</h3>
            <a
              id="detail-memo-link"
              href={`?view=memo&id=${room.id}`}
              className="detail-more-link"
              onClick={(e) => {
                e.preventDefault();
                navigate('memo', room.id);
              }}
            >
              평가하기
            </a>
          </div>
          <div id="detail-stars">
            <div className="ss-top">
              <strong>{ratedValues.length ? starAvg.toFixed(1) : '-'}</strong>
              <span className="ss-stars" aria-label={`평균 ${starAvg.toFixed(1)}점`}>
                {[1, 2, 3, 4, 5].map((i) => (
                  <svg
                    key={i}
                    className={`ss-star-svg${i <= Math.round(starAvg) ? ' is-on' : ''}`}
                    width="15"
                    height="15"
                    viewBox="0 0 24 24"
                    aria-hidden="true"
                  >
                    <path d="M12 2.5l2.9 5.9 6.5.9-4.7 4.6 1.1 6.5L12 17.3l-5.8 3.1 1.1-6.5L2.6 9.3l6.5-.9L12 2.5z" />
                  </svg>
                ))}
              </span>
              <span className="ss-sub">
                {ratedValues.length ? '4개 항목 평균' : '아직 평가 전'}
              </span>
            </div>
            <div className="ss-rows">
              {starValues.map((s) => (
                <div key={s.name} className="ss-row">
                  <span className="ss-name">{s.name}</span>
                  <span className="ss-bar">
                    <span style={{ width: `${(s.value / 5) * 100}%` }} />
                  </span>
                  <span className="ss-num">{s.value || '-'}</span>
                </div>
              ))}
            </div>
          </div>
          <p className={`detail-memo${room.memo ? '' : ' is-empty'}`} id="detail-memo">
            <span className="memo-block-title">현장 메모</span>
            <span className="memo-block-text">
              {room.memo || '작성한 메모가 없어요.'}
            </span>
          </p>
        </section>
      </div>

      <div className="bottom-bar">
        <a
          id="detail-edit-link"
          href={`?view=register&id=${room.id}`}
          className="btn-primary"
          onClick={(e) => {
            e.preventDefault();
            navigate('register', room.id);
          }}
        >
          수정
        </a>
      </div>
    </>
  );
}
