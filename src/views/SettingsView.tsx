/**
 * 설정 화면 (SettingsView)
 * - 화면 테마(시스템/낮/밤) 전환, JSON 데이터 내보내기/불러오기,
 *   예시 매물 복원 및 전체 데이터 초기화를 제공합니다.
 */
import React, { useRef } from 'react';
import { useApp } from '../context/AppContext';

export function SettingsView() {
  const {
    theme,
    setThemeMode,
    exportJson,
    importJson,
    resetData,
    showConfirm,
  } = useApp();

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // JSON 파일 선택 시 데이터를 불러오고 같은 파일을 다시 선택할 수 있도록 input 값 비움
  const handleImportFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      importJson(file);
    }
    e.target.value = '';
  };

  // 초기 샘플 매물 상태로 되돌리기 전 확인 팝업 표시
  const handleResetSample = () => {
    showConfirm({
      title: '예시 매물로 되돌릴까요?',
      desc: '지금까지 직접 등록·수정한 매물과 평가, 가중치, 추가한 체크리스트 항목이 처음 예시 상태로 바뀝니다.',
      warn: '필요하다면 먼저 JSON 파일로 내보내 백업해 주세요.',
      confirmLabel: '되돌리기',
      danger: true,
      onConfirm: () => resetData('sample'),
    });
  };

  // 모든 매물을 삭제하고 빈 상태로 시작하기 전 확인 팝업 표시
  const handleResetEmpty = () => {
    showConfirm({
      title: '모든 매물을 지울까요?',
      desc: '등록한 모든 매물과 평가 기록, 추가한 체크리스트 항목이 영구적으로 삭제되고 빈 상태로 시작합니다.',
      warn: '이 작업은 되돌릴 수 없어요.',
      confirmLabel: '모두 지우기',
      danger: true,
      onConfirm: () => resetData('empty'),
    });
  };

  return (
    <div className="settings-wrap">
      <section className="set-block">
        <div className="set-block-head">
          <span className="set-block-icon" aria-hidden="true">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <circle cx="12" cy="12" r="4" />
            </svg>
          </span>
          <div>
            <h2 className="set-block-title">화면 모드</h2>
          </div>
        </div>

        <div className="theme-options" role="radiogroup" aria-label="화면 모드">
          <button
            type="button"
            className={`theme-option${theme === 'system' ? ' is-selected' : ''}`}
            data-theme-value="system"
            aria-pressed={theme === 'system'}
            onClick={() => setThemeMode('system')}
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <rect x="3" y="4" width="18" height="12" rx="2" />
              <line x1="8" y1="20" x2="16" y2="20" />
              <line x1="12" y1="16" x2="12" y2="20" />
            </svg>
            시스템
          </button>
          <button
            type="button"
            className={`theme-option${theme === 'light' ? ' is-selected' : ''}`}
            data-theme-value="light"
            aria-pressed={theme === 'light'}
            onClick={() => setThemeMode('light')}
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <circle cx="12" cy="12" r="4" />
              <line x1="12" y1="2" x2="12" y2="5" />
              <line x1="12" y1="19" x2="12" y2="22" />
              <line x1="4.93" y1="4.93" x2="7.05" y2="7.05" />
              <line x1="16.95" y1="16.95" x2="19.07" y2="19.07" />
              <line x1="2" y1="12" x2="5" y2="12" />
              <line x1="19" y1="12" x2="22" y2="12" />
              <line x1="4.93" y1="19.07" x2="7.05" y2="16.95" />
              <line x1="16.95" y1="7.05" x2="19.07" y2="4.93" />
            </svg>
            낮
          </button>
          <button
            type="button"
            className={`theme-option${theme === 'dark' ? ' is-selected' : ''}`}
            data-theme-value="dark"
            aria-pressed={theme === 'dark'}
            onClick={() => setThemeMode('dark')}
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" />
            </svg>
            밤
          </button>
        </div>
      </section>

      <section className="set-block">
        <div className="set-block-head">
          <span className="set-block-icon" aria-hidden="true" />
          <div>
            <h2 className="set-block-title">내 데이터</h2>
          </div>
        </div>
        <div className="set-actions">
          <button type="button" className="set-action" onClick={exportJson}>
            <span className="set-action-icon" aria-hidden="true">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                <polyline points="7 10 12 15 17 10" />
                <line x1="12" y1="15" x2="12" y2="3" />
              </svg>
            </span>
            <span className="set-action-text">
              <strong>JSON 내보내기</strong>
            </span>
          </button>

          <label className="set-action data-import-label">
            <input
              ref={fileInputRef}
              type="file"
              accept="application/json,.json"
              hidden
              onChange={handleImportFile}
            />
            <span className="set-action-icon" aria-hidden="true">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                <polyline points="17 8 12 3 7 8" />
                <line x1="12" y1="3" x2="12" y2="15" />
              </svg>
            </span>
            <span className="set-action-text">
              <strong>JSON 불러오기</strong>
            </span>
          </label>
        </div>
      </section>

      <section className="set-block">
        <div className="set-block-head">
          <span className="set-block-icon" aria-hidden="true" />
          <div>
            <h2 className="set-block-title">데이터 초기화</h2>
          </div>
        </div>
        <div className="set-actions">
          <button type="button" className="set-action" onClick={handleResetSample}>
            <span className="set-action-icon" aria-hidden="true">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <polyline points="1 4 1 10 7 10" />
                <path d="M3.51 15a9 9 0 1 0 2.13-9.36L1 10" />
              </svg>
            </span>
            <span className="set-action-text">
              <strong>예시 매물로 되돌리기</strong>
            </span>
          </button>

          <button type="button" className="set-action is-danger" onClick={handleResetEmpty}>
            <span className="set-action-icon" aria-hidden="true">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <polyline points="3 6 5 6 21 6" />
                <path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6" />
                <path d="M10 11v6M14 11v6" />
                <path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2" />
              </svg>
            </span>
            <span className="set-action-text">
              <strong>모든 매물 지우기</strong>
            </span>
          </button>
        </div>
      </section>
    </div>
  );
}
