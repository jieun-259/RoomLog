/**
 * 방문 일정 캘린더 화면 (CalendarView)
 * - 월간 달력에 방문 예정일을 점으로 표시하고, 선택한 날짜의 일정 카드,
 *   해당 월 전체 일정 리스트, '+ 일정 추가' 모달(기존 매물 지정 / 새 매물 등록)을 제공합니다.
 */
import React, { useEffect, useMemo, useState } from 'react';
import { useApp } from '../context/AppContext';
import type { Room } from '../types/room';
import { formatVisitTime } from '../utils/storage';

const WEEKDAY_NAMES = ['일', '월', '화', '수', '목', '금', '토'] as const;

function padTwo(num: number): string {
  return num < 10 ? `0${num}` : String(num);
}

function formatDateKey(year: number, month: number, day: number): string {
  return `${year}-${padTwo(month)}-${padTwo(day)}`;
}

// 시간 미입력('99:99') 매물은 항상 뒤로 정렬되도록 비교 키 생성
function getVisitTimeSortKey(time?: string): string {
  if (!time) return '99:99';
  const trimmed = time.trim();
  const match = trimmed.match(/^(\d{1,2}):(\d{2})$/);
  if (match) {
    return `${match[1].padStart(2, '0')}:${match[2]}`;
  }
  return trimmed;
}

export function CalendarView() {
  const { rooms, navigate, isDark, updateRoom, setVisitDraft, showToast } = useApp();

  const todayInfo = useMemo(() => {
    const now = new Date();
    const y = now.getFullYear();
    const m = now.getMonth() + 1;
    const d = now.getDate();
    return {
      year: y,
      month: m,
      todayDate: formatDateKey(y, m, d),
    };
  }, []);

  const [year, setYear] = useState<number>(todayInfo.year);
  const [month, setMonth] = useState<number>(todayInfo.month);
  const [selectedDate, setSelectedDate] = useState<string>(todayInfo.todayDate);

  // '+ 일정 추가' 모달 상태 (기존 매물에 날짜 지정 또는 새 매물 등록으로 이동)
  const [addModalOpen, setAddModalOpen] = useState(false);
  const [addMode, setAddMode] = useState<'existing' | 'new'>('existing');
  const [draftDate, setDraftDate] = useState<string>(todayInfo.todayDate);
  const [draftTime, setDraftTime] = useState<string>('14:00');
  const [targetRoomId, setTargetRoomId] = useState<string>('');

  const activeRooms = useMemo(() => rooms.filter((r) => !r.closed), [rooms]);

  // 선택한 날짜를 기본값으로 '+ 일정 추가' 모달 열기 (일정 미지정 매물 우선 선택)
  const openAddModal = (dateOverride?: string) => {
    const fallbackMonthDate =
      year === todayInfo.year && month === todayInfo.month
        ? todayInfo.todayDate
        : formatDateKey(year, month, 1);
    const defaultDate = dateOverride || selectedDate || fallbackMonthDate;
    setDraftDate(defaultDate);
    setDraftTime('14:00');
    if (activeRooms.length > 0) {
      setAddMode('existing');
      const unscheduled = activeRooms.find((r) => !r.visitDate);
      setTargetRoomId(String((unscheduled || activeRooms[0]).id));
    } else {
      setAddMode('new');
      setTargetRoomId('');
    }
    setAddModalOpen(true);
  };

  useEffect(() => {
    if (!addModalOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setAddModalOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [addModalOpen]);

  const handleSaveSchedule = (e: React.FormEvent) => {
    e.preventDefault();
    if (!draftDate) {
      showToast('방문 날짜를 선택해 주세요.');
      return;
    }
    if (addMode === 'existing') {
      if (!targetRoomId) {
        showToast('매물을 선택해 주세요.');
        return;
      }
      const ok = updateRoom(targetRoomId, {
        visitDate: draftDate,
        visitTime: draftTime,
      });
      if (ok) {
        const [yStr, mStr] = draftDate.split('-');
        const yNum = parseInt(yStr, 10);
        const mNum = parseInt(mStr, 10);
        if (!Number.isNaN(yNum) && !Number.isNaN(mNum)) {
          setYear(yNum);
          setMonth(mNum);
        }
        setSelectedDate(draftDate);
        setAddModalOpen(false);
        showToast('방문 일정을 추가했어요.');
      }
      return;
    }

    setVisitDraft({ visitDate: draftDate, visitTime: draftTime });
    setAddModalOpen(false);
    navigate('register');
  };

  // 현재 달력 연/월에 속한 방문 일정을 날짜 -> 시간 -> 이름 순으로 정렬
  const monthRooms = useMemo(() => {
    const prefix = `${year}-${padTwo(month)}-`;
    return rooms
      .filter((r) => typeof r.visitDate === 'string' && r.visitDate.startsWith(prefix))
      .sort((a, b) => {
        const dateCmp = (a.visitDate || '').localeCompare(b.visitDate || '');
        if (dateCmp !== 0) return dateCmp;
        const timeCmp = getVisitTimeSortKey(a.visitTime).localeCompare(
          getVisitTimeSortKey(b.visitTime),
        );
        if (timeCmp !== 0) return timeCmp;
        return String(a.name || '').localeCompare(String(b.name || ''), 'ko');
      });
  }, [month, rooms, year]);

  const visitDateSet = useMemo(() => {
    const set = new Set<string>();
    monthRooms.forEach((r) => {
      if (r.visitDate) set.add(r.visitDate);
    });
    return set;
  }, [monthRooms]);

  // 달력에서 클릭한 특정 날짜의 방문 일정 목록
  const dayRooms = useMemo(() => {
    if (!selectedDate) return [];
    return rooms
      .filter((r) => r.visitDate === selectedDate)
      .sort((a, b) => {
        const timeCmp = getVisitTimeSortKey(a.visitTime).localeCompare(
          getVisitTimeSortKey(b.visitTime),
        );
        if (timeCmp !== 0) return timeCmp;
        return String(a.name || '').localeCompare(String(b.name || ''), 'ko');
      });
  }, [rooms, selectedDate]);

  // 7열 달력 그리드(이전 달 말일/다음 달 초일 포함) 셀 배열 생성
  const calendarCells = useMemo(() => {
    const firstDayOfWeek = new Date(year, month - 1, 1).getDay();
    const lastDateOfMonth = new Date(year, month, 0).getDate();
    const prevMonthYear = month === 1 ? year - 1 : year;
    const prevMonth = month === 1 ? 12 : month - 1;
    const lastDateOfPrevMonth = new Date(prevMonthYear, prevMonth, 0).getDate();
    const totalCells = Math.ceil((firstDayOfWeek + lastDateOfMonth) / 7) * 7;

    const cells: Array<{
      key: string;
      day: number;
      outside: boolean;
      dateStr?: string;
    }> = [];

    for (let i = 0; i < totalCells; i += 1) {
      if (i < firstDayOfWeek) {
        const prevDay = lastDateOfPrevMonth - firstDayOfWeek + 1 + i;
        cells.push({ key: `prev-${i}`, day: prevDay, outside: true });
      } else if (i >= firstDayOfWeek + lastDateOfMonth) {
        const nextDay = i - (firstDayOfWeek + lastDateOfMonth) + 1;
        cells.push({ key: `next-${i}`, day: nextDay, outside: true });
      } else {
        const day = i - firstDayOfWeek + 1;
        const dateStr = formatDateKey(year, month, day);
        cells.push({ key: dateStr, day, outside: false, dateStr });
      }
    }
    return cells;
  }, [month, year]);

  const moveMonth = (step: number) => {
    let nextMonth = month + step;
    let nextYear = year;
    if (nextMonth < 1) {
      nextMonth = 12;
      nextYear -= 1;
    } else if (nextMonth > 12) {
      nextMonth = 1;
      nextYear += 1;
    }
    const prefix = `${nextYear}-${padTwo(nextMonth)}-`;
    if (selectedDate && !selectedDate.startsWith(prefix)) {
      setSelectedDate('');
    }
    setYear(nextYear);
    setMonth(nextMonth);
  };

  const goToday = () => {
    const now = new Date();
    const y = now.getFullYear();
    const m = now.getMonth() + 1;
    const d = now.getDate();
    const todayKey = formatDateKey(y, m, d);
    setYear(y);
    setMonth(m);
    setSelectedDate(todayKey);
  };

  const renderThumb = (room: Room, className: string) => {
    if (room.photo) {
      return <img src={room.photo} alt="" className={className} referrerPolicy="no-referrer" />;
    }
    return (
      <span className={`${className} is-empty`}>
        <img src={isDark ? './img/icon-mark-dark.svg' : './img/icon-mark.svg'} alt="" />
      </span>
    );
  };

  const selectedDayTitle = useMemo(() => {
    if (!selectedDate) return '';
    if (selectedDate === todayInfo.todayDate) return '오늘';
    const [yStr, mStr, dStr] = selectedDate.split('-');
    const y = parseInt(yStr, 10);
    const m = parseInt(mStr, 10);
    const d = parseInt(dStr, 10);
    const weekday = WEEKDAY_NAMES[new Date(y, m - 1, d).getDay()];
    return `${m}월 ${d}일 (${weekday})`;
  }, [selectedDate, todayInfo.todayDate]);

  return (
    <div className="calendar-layout">
      <div className="calendar-wrap">
        <div className="calendar-nav">
          <button
            type="button"
            className="calendar-nav-btn"
            aria-label="이전 달"
            title="이전 달"
            onClick={() => moveMonth(-1)}
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <polyline points="15 18 9 12 15 6" />
            </svg>
          </button>

          <h2 className="calendar-month-title tabular-nums">
            {year}년 {month}월
          </h2>

          <div className="calendar-nav-right">
            <button type="button" className="calendar-today-btn" onClick={goToday}>
              오늘
            </button>
            <button
              type="button"
              className="calendar-nav-btn"
              aria-label="다음 달"
              title="다음 달"
              onClick={() => moveMonth(1)}
            >
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <polyline points="9 18 15 12 9 6" />
              </svg>
            </button>
          </div>
        </div>

        <div className="calendar-weekdays" aria-hidden="true">
          {WEEKDAY_NAMES.map((dayName) => (
            <span key={dayName}>{dayName}</span>
          ))}
        </div>

        <div className="calendar-days">
          {calendarCells.map((cell) => {
            if (cell.outside || !cell.dateStr) {
              return (
                <button
                  key={cell.key}
                  type="button"
                  className="calendar-day-btn is-outside"
                  disabled
                >
                  <span className="calendar-day-num">{cell.day}</span>
                  <span className="calendar-dot" />
                </button>
              );
            }
            const dateStr = cell.dateStr;
            const isToday = dateStr === todayInfo.todayDate;
            const hasVisit = visitDateSet.has(dateStr);
            const isSelected = dateStr === selectedDate;
            return (
              <button
                key={cell.key}
                type="button"
                className={`calendar-day-btn${isToday ? ' today' : ''}${
                  hasVisit ? ' has-visit' : ''
                }${isSelected ? ' is-selected' : ''}`}
                data-date={dateStr}
                onClick={() => setSelectedDate(dateStr)}
              >
                <span className="calendar-day-num tabular-nums">{cell.day}</span>
                <span className="calendar-dot" />
              </button>
            );
          })}
        </div>
      </div>

      <div className="calendar-side-col">
        <button
          type="button"
          className="calendar-schedule-add-btn"
          onClick={() => openAddModal(selectedDate)}
        >
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" aria-hidden="true">
            <path d="M12 5v14M5 12h14" />
          </svg>
          일정 추가
        </button>

        <aside className={`day-visit-panel${selectedDate ? '' : ' is-empty'}`}>
          {selectedDate && (
            <h3 className="day-visit-heading">
              {dayRooms.length > 0 ? `${selectedDayTitle} 방문 ` : selectedDayTitle}
              {dayRooms.length > 0 && <span className="count-badge">{dayRooms.length}건</span>}
            </h3>
          )}
          <div className="day-visit-items">
            {!selectedDate ? (
              <p className="day-visit-hint">날짜 선택</p>
            ) : dayRooms.length === 0 ? (
              <p className="calendar-empty-text">방문 일정 없음</p>
            ) : (
              dayRooms.map((room) => (
                <a
                  key={room.id}
                  href={`?view=detail&id=${encodeURIComponent(String(room.id))}`}
                  className="day-visit-item"
                  onClick={(e) => {
                    e.preventDefault();
                    navigate('detail', room.id);
                  }}
                >
                  {renderThumb(room, 'day-visit-thumb')}
                  <div className="day-visit-text">
                    {room.visitTime && (
                      <span className="day-visit-time">{formatVisitTime(room.visitTime)}</span>
                    )}
                    <strong>{room.name || '이름 없는 매물'}</strong>
                    <span>{room.address || ''}</span>
                  </div>
                </a>
              ))
            )}
          </div>
        </aside>
      </div>

      <section className="visit-list-panel">
        <h3 className="visit-list-heading">
          {month}월 방문 일정 <span className="count-badge">{monthRooms.length}건</span>
        </h3>
        {monthRooms.length === 0 ? (
          <p className="calendar-empty-text">방문 일정 없음</p>
        ) : (
          <div className="visit-list-items">
            {monthRooms.map((room) => {
              const dateStr = room.visitDate || '';
              const [yStr, mStr, dStr] = dateStr.split('-');
              const y = parseInt(yStr, 10);
              const m = parseInt(mStr, 10);
              const d = parseInt(dStr, 10);
              const weekday = WEEKDAY_NAMES[new Date(y, m - 1, d).getDay()];
              const isToday = dateStr === todayInfo.todayDate;
              const isPast = dateStr < todayInfo.todayDate;
              const isSelected = dateStr === selectedDate;
              return (
                <a
                  key={room.id}
                  href={`?view=detail&id=${encodeURIComponent(String(room.id))}`}
                  className={`visit-list-item${isSelected ? ' is-selected' : ''}${
                    isToday ? ' is-today' : ''
                  }${isPast ? ' is-past' : ''}`}
                  data-date={dateStr}
                  onClick={(e) => {
                    e.preventDefault();
                    navigate('detail', room.id);
                  }}
                >
                  <span className="visit-list-day">
                    <strong className="tabular-nums">{d}</strong>
                    <small>{isToday ? '오늘' : weekday}</small>
                  </span>
                  {renderThumb(room, 'visit-list-thumb')}
                  <span className="visit-list-body">
                    <span className="visit-list-time">
                      {room.visitTime ? formatVisitTime(room.visitTime) : '시간 미정'}
                    </span>
                    <strong className="visit-list-name">{room.name || '이름 없는 매물'}</strong>
                    <span className="visit-list-address">{room.address || ''}</span>
                  </span>
                </a>
              );
            })}
          </div>
        )}
      </section>

      {addModalOpen && (
        <div
          className="room-picker-dim"
          onClick={(e) => {
            if (e.target === e.currentTarget) setAddModalOpen(false);
          }}
        >
          <div
            className="room-picker"
            style={{ height: 'auto', maxWidth: 460 }}
            role="dialog"
            aria-modal="true"
            aria-label="방문 일정 추가"
          >
            <div className="room-picker-head">
              <strong>방문 일정 추가</strong>
              <button
                type="button"
                className="room-picker-close"
                aria-label="닫기"
                onClick={() => setAddModalOpen(false)}
              >
                ×
              </button>
            </div>

            <div className="visit-modal-tabs" role="tablist">
              <button
                type="button"
                role="tab"
                aria-selected={addMode === 'existing'}
                className={`visit-modal-tab${addMode === 'existing' ? ' is-active' : ''}`}
                disabled={activeRooms.length === 0}
                onClick={() => setAddMode('existing')}
              >
                기존 매물 지정
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={addMode === 'new'}
                className={`visit-modal-tab${addMode === 'new' ? ' is-active' : ''}`}
                onClick={() => setAddMode('new')}
              >
                새 매물 등록
              </button>
            </div>

            <form className="visit-modal-form" onSubmit={handleSaveSchedule}>
              {addMode === 'existing' && (
                <div className="form-field" style={{ marginBottom: 0 }}>
                  <label htmlFor="visit-modal-room" className="field-label">
                    매물 선택
                  </label>
                  <select
                    id="visit-modal-room"
                    className="visit-modal-select"
                    value={targetRoomId}
                    onChange={(e) => setTargetRoomId(e.target.value)}
                  >
                    {activeRooms.map((r) => (
                      <option key={r.id} value={String(r.id)}>
                        {r.name || '이름 없는 매물'}
                        {r.visitDate ? ` (${r.visitDate})` : ''}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div className="form-grid form-grid-2">
                <div className="form-field" style={{ marginBottom: 0 }}>
                  <label htmlFor="visit-modal-date" className="field-label">
                    방문 예정일
                  </label>
                  <input
                    id="visit-modal-date"
                    type="date"
                    className="date-input"
                    value={draftDate}
                    onChange={(e) => setDraftDate(e.target.value)}
                  />
                </div>
                <div className="form-field" style={{ marginBottom: 0 }}>
                  <label htmlFor="visit-modal-time" className="field-label">
                    방문 시간
                  </label>
                  <input
                    id="visit-modal-time"
                    type="time"
                    className="date-input"
                    value={draftTime}
                    onChange={(e) => setDraftTime(e.target.value)}
                  />
                </div>
              </div>

              <div className="modal-actions" style={{ marginTop: 4 }}>
                <button
                  type="button"
                  className="btn-outline"
                  onClick={() => setAddModalOpen(false)}
                >
                  취소
                </button>
                <button type="submit" className="btn-primary">
                  {addMode === 'existing' ? '일정 저장' : '매물 등록으로 이동'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
