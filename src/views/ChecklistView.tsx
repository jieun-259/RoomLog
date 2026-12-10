/**
 * 현장 체크리스트 화면 (ChecklistView)
 * - 매물별 방문 전/현장 확인/계약 전 체크 항목을 아코디언 형태로 관리하고,
 *   사용자가 직접 추가한 체크 항목(기타)을 모든 매물에 공통 반영합니다.
 */
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useApp } from '../context/AppContext';
import { CHECK_GROUPS, DEFAULT_CHECK_ITEMS } from '../data/defaults';
import { formatPrice } from '../utils/storage';

export function ChecklistView() {
  const {
    route,
    rooms,
    findRoom,
    customCheckItems,
    toggleChecklistItem,
    addCustomCheckItem,
    removeCustomCheckItem,
    openRoomPicker,
    openRoomInfo,
    showConfirm,
    navigate,
    goBack,
    showToast,
    isDark,
  } = useApp();

  // 상세 화면에서 넘어온 경우 특정 매물 ID가 고정됨
  const lockedId = route.id ?? null;
  const [selectedId, setSelectedId] = useState<string | number | null>(
    () => lockedId ?? rooms[0]?.id ?? null,
  );
  // 그룹별 아코디언 열림 상태 (기본적으로 '방문 전'만 펼쳐둠)
  const [openGroups, setOpenGroups] = useState<Record<string, boolean>>({ '방문 전': true });
  const [newItemText, setNewItemText] = useState('');
  const newItemInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (lockedId !== null && lockedId !== undefined) {
      setSelectedId(lockedId);
    }
  }, [lockedId]);

  const activeRoom = useMemo(() => {
    const candidate = lockedId ? findRoom(lockedId) : findRoom(selectedId);
    return candidate || rooms[0] || undefined;
  }, [findRoom, lockedId, rooms, selectedId]);

  const checkedMap = activeRoom?.checklist || {};

  const toggleGroup = (title: string) => {
    setOpenGroups((prev) => ({ ...prev, [title]: !prev[title] }));
  };

  // 중복되지 않은 새 체크 항목을 추가하고 '기타' 그룹 펼치기
  const handleAddItem = () => {
    const trimmed = newItemText.trim();
    if (!trimmed) {
      newItemInputRef.current?.focus();
      return;
    }
    if (DEFAULT_CHECK_ITEMS.includes(trimmed) || customCheckItems.includes(trimmed)) {
      setNewItemText('');
      return;
    }
    addCustomCheckItem(trimmed);
    setNewItemText('');
    setOpenGroups((prev) => ({ ...prev, 기타: true }));
  };

  // 저장 확인 모달 후 같은 매물의 별점·메모 화면으로 이동
  const handleContinueToMemo = () => {
    if (!activeRoom) {
      showToast('먼저 매물을 등록해 주세요.');
      return;
    }
    showConfirm({
      title: '저장하고 넘어가시겠습니까?',
      desc: '체크한 항목을 저장하고 별점·메모 화면으로 이동해요.',
      onConfirm: () => {
        navigate('memo', activeRoom.id);
      },
    });
  };

  const handleSave = () => {
    showToast('체크리스트를 저장했어요.');
    if (lockedId && activeRoom) {
      goBack('detail', activeRoom.id);
    }
  };

  const emptyLogo = isDark ? './img/icon-mark-dark.svg' : './img/icon-mark.svg';
  const pickerThumb = activeRoom?.photo || emptyLogo;

  return (
    <section aria-label="현장 체크리스트" className="checklist-page">
      {!lockedId && rooms.length > 0 && (
        <div className="form-field checklist-picker-field">
          <label className="form-label">확인할 매물</label>
          <button
            type="button"
            className="room-picker-btn"
            onClick={() =>
              openRoomPicker({
                title: '매물 고르기',
                currentId: activeRoom?.id,
                onPick: (id) => setSelectedId(id),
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
            {activeRoom ? activeRoom.name : '등록된 매물이 없어요'}
          </p>
          <p className="room-context-sub">
            {activeRoom
              ? `${formatPrice(activeRoom)}${activeRoom.visitDate ? ` · 방문일 ${activeRoom.visitDate}` : ''}`
              : '먼저 매물을 등록해 주세요.'}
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

      <div className="checklist-list">
        {CHECK_GROUPS.map((group) => {
          const isOpen = Boolean(openGroups[group.title]);
          const doneCount = group.items.filter((item) => Boolean(checkedMap[item])).length;
          return (
            <div
              key={group.title}
              className={`check-group${isOpen ? ' is-open' : ''}`}
              data-group={group.title}
            >
              <button
                type="button"
                className="check-group-title"
                aria-expanded={isOpen}
                onClick={() => toggleGroup(group.title)}
              >
                {group.title}{' '}
                <span>
                  {doneCount} / {group.items.length}
                </span>
                <svg
                  className="check-group-arrow"
                  width="18"
                  height="18"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <polyline points="6 9 12 15 18 9" />
                </svg>
              </button>
              <div className="check-group-body">
                {group.items.map((item) => (
                  <div key={item} className="check-row">
                    <label className="check-label">
                      <input
                        type="checkbox"
                        checked={Boolean(checkedMap[item])}
                        disabled={!activeRoom}
                        onChange={() => activeRoom && toggleChecklistItem(activeRoom.id, item)}
                      />
                      <span>{item}</span>
                    </label>
                  </div>
                ))}
              </div>
            </div>
          );
        })}

        {customCheckItems.length > 0 && (
          <div
            className={`check-group${openGroups['기타'] ? ' is-open' : ''}`}
            data-group="기타"
          >
            <button
              type="button"
              className="check-group-title"
              aria-expanded={Boolean(openGroups['기타'])}
              onClick={() => toggleGroup('기타')}
            >
              기타{' '}
              <span>
                {customCheckItems.filter((item) => Boolean(checkedMap[item])).length} /{' '}
                {customCheckItems.length}
              </span>
              <svg
                className="check-group-arrow"
                width="18"
                height="18"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <polyline points="6 9 12 15 18 9" />
              </svg>
            </button>
            <div className="check-group-body">
              {customCheckItems.map((item, idx) => (
                <div key={item} className="check-row is-custom">
                  <label className="check-label">
                    <input
                      type="checkbox"
                      checked={Boolean(checkedMap[item])}
                      disabled={!activeRoom}
                      onChange={() => activeRoom && toggleChecklistItem(activeRoom.id, item)}
                    />
                    <span>{item}</span>
                  </label>
                  <button
                    type="button"
                    className="check-delete-btn"
                    aria-label={`${item} 항목 삭제`}
                    onClick={() => removeCustomCheckItem(idx)}
                  >
                    ×
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      <div className="check-add-row">
        <input
          ref={newItemInputRef}
          id="new-check-item"
          type="text"
          className="text-input"
          placeholder="직접 추가할 체크 항목"
          value={newItemText}
          onChange={(e) => setNewItemText(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault();
              handleAddItem();
            }
          }}
        />
        <button type="button" className="check-add-btn" onClick={handleAddItem}>
          추가
        </button>
      </div>

      <div className="bottom-bar">
        <button type="button" className="btn-continue" onClick={handleContinueToMemo}>
          별점·메모 이어서 하기
        </button>
        <button type="button" className="btn-primary" onClick={handleSave}>
          저장
        </button>
      </div>
    </section>
  );
}
