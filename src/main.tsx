/**
 * 앱 진입점 (Entry Point)
 * - 전역 CSS를 불러오고 React 루트 컴포넌트(App)를 DOM에 마운트합니다.
 */
import {createRoot} from 'react-dom/client';
import App from './App.tsx';
import './index.css';

// index.html의 #root 요소에 룸로그 앱 전체를 렌더링
createRoot(document.getElementById('root')!).render(<App />);
