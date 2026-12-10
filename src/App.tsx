/**
 * 최상위 App 컴포넌트
 * - AppProvider로 전역 상태를 공급하고, 현재 route.view 값에 따라 각 페이지 화면을 전환합니다.
 */
import React from 'react';
import { AppShell } from './components/AppShell';
import { GlobalModals } from './components/GlobalModals';
import { AppProvider, useApp } from './context/AppContext';
import { CalendarView } from './views/CalendarView';
import { ChecklistView } from './views/ChecklistView';
import { CompareView } from './views/CompareView';
import { DetailView } from './views/DetailView';
import { HomeView } from './views/HomeView';
import { MemoView } from './views/MemoView';
import { RegisterView } from './views/RegisterView';
import { SettingsView } from './views/SettingsView';
import { WeightsView } from './views/WeightsView';

// 현재 경로(route.view)에 맞는 페이지 뷰를 선택해 렌더링하는 내부 라우터
function ViewRouter() {
  const { route } = useApp();

  switch (route.view) {
    case 'home':
      return <HomeView />;
    case 'detail':
      return <DetailView />;
    case 'register':
      return <RegisterView />;
    case 'checklist':
      return <ChecklistView />;
    case 'memo':
      return <MemoView />;
    case 'calendar':
      return <CalendarView />;
    case 'weights':
      return <WeightsView />;
    case 'compare':
      return <CompareView />;
    case 'settings':
      return <SettingsView />;
    default:
      return <HomeView />;
  }
}

export default function App() {
  return (
    <AppProvider>
      {/* 공통 헤더/사이드바/하단 탭 프레임 */}
      <AppShell>
        <ViewRouter />
      </AppShell>
      {/* 검색, 매물 선택, 1:1 비교, 사진 뷰어 등 전역 모달 모음 */}
      <GlobalModals />
    </AppProvider>
  );
}
