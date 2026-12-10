/**
 * 메모와 별점 화면 (MemoView)
 * - 채광·방음·수압·청결 4가지 항목 별점(1~5점)과 현장 메모(최대 300자)를 입력하고,
 *   입력 즉시 또는 150ms 디바운스 자동 저장으로 데이터를 보존합니다.
 */
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useApp } from '../context/AppContext';
import { STAR_CATEGORIES } from '../data/defaults';
import type { StarCategory } from '../types/room';
import {
  formatPrice,
  loadMemoSelectedRoomId,
  saveMemoSelectedRoomId,
} from '../utils/storage';

type StarsState = Record<StarCategory, number>;

const EMPTY_STARS: StarsState = {
  채광: 0,
  방음: 0,
  수압: 0,
  청결: 0,
};

export function MemoView() {
  const {
    route,
    rooms,
    findRoom,
    saveRoomMemoAndStars,
    openRoomPicker,
    openRoomInfo,
    showConfirm,
    navigate,
    showToast,
    isDark,
  } = useApp();

  const lockedId = route.id ?? null;

  // 탭 메뉴로 진입 시 마지막으로 평가하던 매물을 기억해 자동으로 불러옴
  const [selectedId, setSelectedId] = useState<string | number | null>(() => {
    if (lockedId !== null && lockedId !== undefined) return lockedId;
    const remembered = loadMemoSelectedRoomId();
    if (remembered && findRoom(remembered)) return remembered;
    return rooms[0]?.id ?? null;
  });

  useEffect(() => {
    if (lockedId !== null && lockedId !== undefined) {
      setSelectedId(lockedId);
    }
  }, [lockedId]);

  const activeRoom = useMemo(() => {
    const candidate = lockedId ? findRoom(lockedId) : findRoom(selectedId);
    return candidate || rooms[0] || undefined;
  }, [findRoom, lockedId, rooms, selectedId]);

  const [stars, setStars] = useState<StarsState>(EMPTY_STARS);
  const [memo, setMemo] = useState('');
  const autoSaveTimerRef = useRef<number | null>(null);
  const activeRoomId = activeRoom?.id ?? null;

  // 선택된 매물이 바뀔 때마다 해당 매물의 별점/메모로 에디터 상태 동기화
  useEffect(() => {
    if (autoSaveTimerRef.current) {
      window.clearTimeout(autoSaveTimerRef.current);
      autoSaveTimerRef.current = null;
    }
    if (!activeRoom) {
      setStars({ ...EMPTY_STARS });
      setMemo('');
      return;
    }
    setStars({
      채광: Number(activeRoom.stars?.['채광']) || 0,
      방음: Number(activeRoom.stars?.['방음']) || 0,
      수압: Number(activeRoom.stars?.['수압']) || 0,
      청결: Number(activeRoom.stars?.['청결']) || 0,
    });
    setMemo(activeRoom.memo || '');
    if (!lockedId) {
      saveMemoSelectedRoomId(activeRoom.id);
    }
  }, [activeRoomId, lockedId]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    return () => {
      if (autoSaveTimerRef.current) {
        window.clearTimeout(autoSaveTimerRef.current);
      }
    };
  }, []);

  const averageScore = useMemo(() => {
    const sum = STAR_CATEGORIES.reduce((acc, cat) => acc + (Number(stars[cat]) || 0), 0);
    return sum / STAR_CATEGORIES.length;
  }, [stars]);

  // 별점 클릭 시 즉시 저장해 '평가 완료' 상태 반영
  const handleStarClick = (category: StarCategory, value: number) => {
    if (!activeRoom) return;
    const nextStars: StarsState = { ...stars, [category]: value };
    setStars(nextStars);
    if (autoSaveTimerRef.current) {
      window.clearTimeout(autoSaveTimerRef.current);
      autoSaveTimerRef.current = null;
    }
    saveRoomMemoAndStars(activeRoom.id, nextStars, memo);
  };

  // 메모 타이핑 시 150ms 디바운스 후 자동 저장
  const handleMemoChange = (nextText: string) => {
    setMemo(nextText);
    if (!activeRoom) return;
    if (autoSaveTimerRef.current) {
      window.clearTimeout(autoSaveTimerRef.current);
    }
    const targetId = activeRoom.id;
    const currentStars = { ...stars };
    autoSaveTimerRef.current = window.setTimeout(() => {
      autoSaveTimerRef.current = null;
      saveRoomMemoAndStars(targetId, currentStars, nextText);
    }, 150);
  };

  // 다른 매물로 전환하거나 포커스를 벗어날 때 대기 중인 자동 저장을 즉시 확정
  const flushAutoSave = () => {
    if (autoSaveTimerRef.current) {
      window.clearTimeout(autoSaveTimerRef.current);
      autoSaveTimerRef.current = null;
    }
    if (activeRoom) {
      saveRoomMemoAndStars(activeRoom.id, stars, memo);
    }
  };

  const handleSave = () => {
    if (autoSaveTimerRef.current) {
      window.clearTimeout(autoSaveTimerRef.current);
      autoSaveTimerRef.current = null;
    }
    if (!activeRoom) {
      showToast('저장할 매물을 먼저 선택해 주세요.');
      return;
    }
    const trimmed = memo.trim();
    setMemo(trimmed);
    const ok = saveRoomMemoAndStars(activeRoom.id, stars, trimmed);
    if (!ok) {
      showToast('저장하지 못했어요. 잠시 후 다시 시도해 주세요.');
      return;
    }
    if (!lockedId) {
      saveMemoSelectedRoomId(activeRoom.id);
    }
    showToast('메모와 별점을 저장했어요.');
    navigate('home');
  };

  const handleContinueToChecklist = () => {
    if (!activeRoom) {
      showToast('매물을 먼저 선택해 주세요.');
      return;
    }
    showConfirm({
      title: '저장하고 넘어가시겠습니까?',
      desc: '별점과 메모를 저장하고 현장 체크리스트 화면으로 이동해요.',
      onConfirm: () => {
        if (autoSaveTimerRef.current) {
          window.clearTimeout(autoSaveTimerRef.current);
          autoSaveTimerRef.current = null;
        }
        const trimmed = memo.trim();
        const ok = saveRoomMemoAndStars(activeRoom.id, stars, trimmed);
        if (!ok) {
          showToast('저장하지 못했어요. 잠시 후 다시 시도해 주세요.');
          return;
        }
        navigate('checklist', activeRoom.id);
      },
    });
  };

  const emptyLogo = isDark ? './img/icon-mark-dark.svg' : './img/icon-mark.svg';
  const pickerThumb = activeRoom?.photo || emptyLogo;

  return (
    <section aria-label="별점과 메모" className="memo-page">
      {!lockedId && rooms.length > 0 && (
        <div id="memo-select-wrap" className="form-field eval-picker-field">
          <label className="form-label">평가할 매물</label>
          <button
            type="button"
            className="room-picker-btn"
            onClick={() =>
              openRoomPicker({
                title: '매물 고르기',
                currentId: activeRoom?.id,
                onPick: (pickedId) => {
                  flushAutoSave();
                  saveMemoSelectedRoomId(pickedId);
                  setSelectedId(pickedId);
                },
              })
            }
          >
            <span className="rpb-thumb">
              <img
                src={pickerThumb}
                alt=""
                style={activeRoom?.photo ? undefined : { padding: '8px', objectFit: 'contain' }}
              />
            </span>
            <span className="rpb-text">
              <strong>{activeRoom ? activeRoom.name : '매물 고르기'}</strong>
              <span>{activeRoom ? '다른 매물 고르기' : '매물을 선택해 주세요'}</span>
            </span>
          </button>
        </div>
      )}

      <div className="room-context-card">
        <div className="room-context-main">
          <p className="room-context-title">
            {activeRoom ? activeRoom.name || '이름 없는 매물' : '등록된 매물이 없어요'}
          </p>
          <p className="room-context-sub">
            {activeRoom
              ? `${formatPrice(activeRoom)}${activeRoom.visitDate ? ` · 방문일 ${activeRoom.visitDate}` : ''}`
              : '먼저 매물을 등록해 주세요'}
          </p>
        </div>
        {activeRoom && (
          <button
            type="button"
            className="room-info-btn"
            onClick={() => openRoomInfo(activeRoom.id)}
          >
            매물 정보
          </button>
        )}
      </div>

      <div className="rating-card">
        {STAR_CATEGORIES.map((category) => {
          const current = Number(stars[category]) || 0;
          return (
            <div key={category} className="rating-row">
              <span className="rating-label">{category}</span>
              <div className="star-group" role="group" aria-label={`${category} 별점`}>
                {[1, 2, 3, 4, 5].map((val) => {
                  const filled = val <= current;
                  return (
                    <button
                      key={val}
                      type="button"
                      className={`star-btn${filled ? ' is-filled' : ''}`}
                      aria-label={`${category} ${val}점`}
                      aria-pressed={filled}
                      disabled={!activeRoom}
                      onClick={() => handleStarClick(category, val)}
                    >
                      <svg className="star-icon" viewBox="0 0 24 24" aria-hidden="true">
                        <path d="M12 2.5l2.9 5.9 6.5.9-4.7 4.6 1.1 6.5L12 17.3l-5.8 3.1 1.1-6.5L2.6 9.3l6.5-.9L12 2.5z" />
                      </svg>
                    </button>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>

      <div className="average-card">
        <span className="average-score-label">평균 별점</span>
        <span className="average-score-value">
          <svg className="avg-star" viewBox="0 0 24 24" aria-hidden="true">
            <path d="M12 2.5l2.9 5.9 6.5.9-4.7 4.6 1.1 6.5L12 17.3l-5.8 3.1 1.1-6.5L2.6 9.3l6.5-.9L12 2.5z" />
          </svg>
          <span className="avg-num tabular-nums">{averageScore.toFixed(1)}</span>
          <span className="avg-max">/ 5</span>
        </span>
      </div>

      <div className="memo-card">
        <label className="form-label" htmlFor="room-memo">
          현장 메모
        </label>
        <textarea
          id="room-memo"
          className="textarea-input memo-textarea"
          maxLength={300}
          placeholder="집 상태, 주변 환경, 중개사 이야기 등 현장에서 느낀 점을 자유롭게 적어 주세요."
          value={memo}
          disabled={!activeRoom}
          onChange={(e) => handleMemoChange(e.target.value)}
          onBlur={flushAutoSave}
        />
        <p className="memo-count tabular-nums">
          <span id="memo-count">{memo.length}</span> / 300자
        </p>
      </div>

      <div className="bottom-bar">
        <button type="button" className="btn-continue" onClick={handleContinueToChecklist}>
          체크리스트 이어서 하기
        </button>
        <button type="button" id="save-memo-btn" className="btn-primary" onClick={handleSave}>
          저장
        </button>
      </div>
    </section>
  );
}
