/**
 * 공통 앱 셸(AppShell) 컴포넌트
 * - 상단 고정 헤더, PC 사이드바/모바일 드로어 메뉴, 모바일 하단 탭바, 토스트 알림을 렌더링합니다.
 */
import React, { useEffect } from 'react';
import { useApp } from '../context/AppContext';
import type { AppView } from '../types/room';

// 사이드바 및 모바일 드로어에 표시할 전체 메뉴 목록
const NAV_ITEMS: { view: AppView; label: string; icon: React.ReactNode }[] = [
  {
    view: 'home',
    label: '홈',
    icon: (
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M4 10.5 12 4l8 6.5V20H4z" />
        <path d="M10 20v-5h4v5" />
      </svg>
    ),
  },
  {
    view: 'register',
    label: '매물 등록',
    icon: (
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <rect x="4" y="4" width="16" height="16" rx="3" />
        <path d="M12 8.5v7M8.5 12h7" />
      </svg>
    ),
  },
  {
    view: 'checklist',
    label: '체크리스트',
    icon: (
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <rect x="5" y="4" width="14" height="17" rx="2.5" />
        <path d="M9 4.5V3h6v1.5" />
        <path d="M9 11l2 2 4-4" />
        <path d="M9 17h6" />
      </svg>
    ),
  },
  {
    view: 'memo',
    label: '메모와 별점',
    icon: (
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M12 4.5l2.2 4.5 5 .7-3.6 3.5.9 4.9-4.5-2.4-4.5 2.4.9-4.9L4.8 9.7l5-.7z" />
      </svg>
    ),
  },
  {
    view: 'calendar',
    label: '방문 일정',
    icon: (
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <rect x="4" y="5" width="16" height="15" rx="2.5" />
        <path d="M4 10h16M9 3v4M15 3v4" />
      </svg>
    ),
  },
  {
    view: 'weights',
    label: '가중치 설정',
    icon: (
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M4 7h16M4 12h16M4 17h16" />
        <circle cx="9" cy="7" r="2" fill="currentColor" />
        <circle cx="15" cy="12" r="2" fill="currentColor" />
        <circle cx="10" cy="17" r="2" fill="currentColor" />
      </svg>
    ),
  },
  {
    view: 'compare',
    label: '매물 비교',
    icon: (
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <rect x="3" y="4" width="18" height="16" rx="2.5" />
        <path d="M3 10h18M12 4v16" />
      </svg>
    ),
  },
  {
    view: 'settings',
    label: '설정',
    icon: (
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <circle cx="12" cy="12" r="3" />
        <path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z" />
      </svg>
    ),
  },
];

// 모바일 하단 탭바에 표시할 핵심 5개 메뉴
const TAB_ITEMS: { view: AppView; label: string; icon: React.ReactNode }[] = [
  NAV_ITEMS[0],
  NAV_ITEMS[2],
  { ...NAV_ITEMS[3], label: '별점·메모' },
  NAV_ITEMS[4],
  NAV_ITEMS[7],
];

export function AppShell({ children }: { children: React.ReactNode }) {
  const {
    route,
    navigate,
    goBack,
    findRoom,
    sidebarCollapsed,
    toggleSidebarCollapsed,
    mobileMenuOpen,
    setMobileMenuOpen,
    openSpotlight,
    toastMessage,
    toastKey,
  } = useApp();

  const isMac =
    typeof navigator !== 'undefined' && /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent);

  // 룸로그 공식 워드마크 로고 경로
  const LOGO_SRC = './assets/logo.png';

  // 상세/등록/가중치/비교 등 하위 화면에서는 좌측에 뒤로가기 버튼을 표시
  const isInnerBack =
    route.view === 'detail' ||
    route.view === 'register' ||
    route.view === 'weights' ||
    route.view === 'compare' ||
    ((route.view === 'checklist' || route.view === 'memo') && Boolean(route.id));

  const editingRoom = route.view === 'register' && route.id ? findRoom(route.id) : undefined;
  const detailRoom = route.view === 'detail' && route.id ? findRoom(route.id) : undefined;

  const pageTitle = (() => {
    switch (route.view) {
      case 'home':
        return '홈';
      case 'detail':
        return detailRoom?.name || '매물 상세';
      case 'register':
        return editingRoom ? '매물 수정' : '매물 등록';
      case 'checklist':
        return '현장 체크리스트';
      case 'memo':
        return '메모와 별점';
      case 'calendar':
        return '방문 일정';
      case 'weights':
        return '가중치 설정';
      case 'compare':
        return '매물 비교';
      case 'settings':
        return '설정';
    }
  })();

  // 현재 페이지에 맞춰 브라우저 탭 제목(<title>)을 룸로그 브랜드로 갱신
  useEffect(() => {
    if (route.view === 'home') {
      document.title = '룸로그';
    } else {
      document.title = `${pageTitle} · 룸로그`;
    }
  }, [pageTitle, route.view]);

  // 모바일 슬라이드 메뉴가 열려 있을 때 배경 스크롤 잠금
  useEffect(() => {
    document.body.style.overflow = mobileMenuOpen ? 'hidden' : '';
    return () => {
      document.body.style.overflow = '';
    };
  }, [mobileMenuOpen]);

  const handleBackClick = () => {
    if (route.view === 'register' && route.id) {
      navigate('detail', route.id);
    } else if ((route.view === 'checklist' || route.view === 'memo') && route.id) {
      goBack('detail', route.id);
    } else {
      goBack('home');
    }
  };

  // 메인 탭 화면에서만 모바일 하단 탭바를 노출
  const showBottomTabs =
    route.view === 'home' ||
    route.view === 'calendar' ||
    route.view === 'settings' ||
    ((route.view === 'checklist' || route.view === 'memo') && !route.id);

  return (
    <>
      {/* 상단 고정 헤더 */}
      <header className="app-header">
        {isInnerBack ? (
          <button
            type="button"
            className="back-btn"
            aria-label="뒤로 가기"
            onClick={handleBackClick}
          >
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
              <polyline points="15 18 9 12 15 6" />
            </svg>
          </button>
        ) : (
          <button
            type="button"
            className="menu-btn"
            aria-label="메뉴 열기"
            aria-expanded={mobileMenuOpen}
            onClick={() => setMobileMenuOpen(true)}
          >
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
              <path d="M4 7h16M4 12h16M4 17h16" />
            </svg>
          </button>
        )}

        {route.view === 'home' ? (
          <h1 className="header-title">
            <span className="title-brand">
              <img src={LOGO_SRC} alt="룸로그 ROOMLOG" className="brand-logo" />
            </span>
            <span className="title-page">홈</span>
          </h1>
        ) : (
          <h1 className="header-title">{pageTitle}</h1>
        )}

        <button
          type="button"
          className="spot-trigger"
          aria-label="매물 검색"
          onClick={openSpotlight}
        >
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" aria-hidden="true">
            <circle cx="11" cy="11" r="6.5" />
            <path d="M16 16l4 4" />
          </svg>
          <span className="spot-trigger-text">매물 검색</span>
          <kbd className="spot-trigger-key">{isMac ? '⌘K' : 'Ctrl+K'}</kbd>
        </button>

        {isInnerBack && (
          <button
            type="button"
            className="menu-btn menu-btn-right"
            aria-label="메뉴 열기"
            aria-expanded={mobileMenuOpen}
            onClick={() => setMobileMenuOpen(true)}
          >
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
              <path d="M4 7h16M4 12h16M4 17h16" />
            </svg>
          </button>
        )}
      </header>

      <div
        className={`menu-dim${mobileMenuOpen ? ' is-open' : ''}`}
        aria-hidden={!mobileMenuOpen}
        onClick={() => setMobileMenuOpen(false)}
      />

      <aside className={`side-menu${mobileMenuOpen ? ' is-open' : ''}`} aria-label="주 메뉴">
        <div className="side-menu-head">
          <a
            href="#home"
            className="side-menu-brand"
            aria-label="룸로그 홈으로"
            onClick={(e) => {
              e.preventDefault();
              navigate('home');
            }}
          >
            <img src={LOGO_SRC} alt="룸로그 ROOMLOG" className="brand-logo" />
          </a>
          <button
            type="button"
            className="menu-close-btn"
            aria-label="메뉴 닫기"
            onClick={() => setMobileMenuOpen(false)}
          >
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true">
              <path d="M6 6l12 12M18 6L6 18" />
            </svg>
          </button>
        </div>

        <nav className="side-menu-nav">
          {NAV_ITEMS.map((item) => {
            const isActive =
              route.view === item.view ||
              (item.view === 'home' && route.view === 'detail');
            return (
              <a
                key={item.view}
                href={`?view=${item.view}`}
                title={item.label}
                className={`side-menu-link${item.view === 'settings' ? ' side-menu-link-settings' : ''}${isActive ? ' is-active' : ''}`}
                onClick={(e) => {
                  e.preventDefault();
                  navigate(item.view);
                }}
              >
                <span className="side-icon">{item.icon}</span>
                <span className="side-label">{item.label}</span>
              </a>
            );
          })}
        </nav>

        <button
          type="button"
          className="sidebar-toggle"
          title={sidebarCollapsed ? '사이드바 펼치기' : '사이드바 접기'}
          aria-expanded={!sidebarCollapsed}
          onClick={toggleSidebarCollapsed}
        >
          <span className="side-icon">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <rect x="4" y="4" width="16" height="16" rx="3" />
              <path d="M9 4v16" />
              <path d="M15 9.5 12.5 12l2.5 2.5" />
            </svg>
          </span>
          <span className="side-label">
            {sidebarCollapsed ? '사이드바 펼치기' : '사이드바 접기'}
          </span>
        </button>
      </aside>

      <main className="main-wrap">
        <div className={route.view === 'detail' ? 'detail-page' : 'container'}>
          {children}
        </div>
      </main>

      {showBottomTabs && (
        <nav className="tab-bar" aria-label="하단 탭">
          {TAB_ITEMS.map((tab) => {
            const isActive = route.view === tab.view;
            return (
              <a
                key={tab.view}
                href={`?view=${tab.view}`}
                className={`tab-item${isActive ? ' is-active' : ''}`}
                onClick={(e) => {
                  e.preventDefault();
                  navigate(tab.view);
                }}
              >
                {tab.icon}
                <span>{tab.label}</span>
              </a>
            );
          })}
        </nav>
      )}

      <p
        key={toastKey}
        id="app-toast"
        className={`app-toast${toastMessage ? ' is-show' : ''}`}
        role="status"
        hidden={!toastMessage}
      >
        {toastMessage}
      </p>
    </>
  );
}
