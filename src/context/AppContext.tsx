/**
 * 앱 전역 상태 관리 컨텍스트 (AppContext)
 * - 매물 목록 CRUD, URL 기반 화면 라우팅, 가중치/거리 기준/테마 설정,
 *   모달 열기/닫기, JSON 내보내기·불러오기, 전역 단축키(Ctrl+K)를 관리합니다.
 */
import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { DEFAULT_WEIGHTS, STAR_CATEGORIES, WEIGHT_KEYS, WEIGHT_PRESETS } from '../data/defaults';
import type {
  AppView,
  HomeSort,
  Room,
  RouteState,
  StarCategory,
  ThemeMode,
  VisitDraft,
  Weights,
} from '../types/room';
import {
  applyDefaultPalette,
  applyThemeToDom,
  buildExportData,
  cloneDefaultRooms,
  getTheme,
  loadCheckItems,
  loadDistanceGoodMin,
  loadHomeSort,
  loadReferenceAddress,
  loadRooms,
  loadSelectedPreset,
  loadWeights,
  normalizeRoomAssetUrls,
  ROOMS_SEED_VERSION,
  saveCheckItems,
  saveDistanceGoodMin,
  saveHomeSort,
  saveReferenceAddress,
  saveRooms,
  saveTheme,
  saveWeights,
} from '../utils/storage';

export interface RoomPickerOptions {
  title?: string;
  currentId?: string | number | null;
  disabledId?: string | number | null;
  disabledText?: string;
  hideClosed?: boolean;
  onPick: (id: string | number) => void;
}

export interface ConfirmOptions {
  title: string;
  desc: string;
  warn?: string;
  confirmLabel?: string;
  cancelLabel?: string;
  danger?: boolean;
  onConfirm: () => void;
}

export interface PhotoViewerState {
  photos: string[];
  startIndex: number;
  title: string;
}

interface AppContextValue {
  route: RouteState;
  navigate: (view: AppView, id?: string | number | null, replace?: boolean) => void;
  goBack: (fallbackView?: AppView, fallbackId?: string | number | null) => void;
  rooms: Room[];
  findRoom: (id: string | number | null | undefined) => Room | undefined;
  addRoom: (roomData: Omit<Room, 'id'>) => Room | null;
  updateRoom: (id: string | number, roomData: Partial<Room>) => boolean;
  deleteRoom: (id: string | number) => void;
  toggleLike: (id: string | number) => void;
  toggleClosed: (id: string | number) => void;
  toggleChecklistItem: (id: string | number, item: string) => void;
  saveRoomMemoAndStars: (
    id: string | number,
    stars: Partial<Record<StarCategory, number>>,
    memo: string,
  ) => boolean;
  customCheckItems: string[];
  addCustomCheckItem: (text: string) => boolean;
  removeCustomCheckItem: (index: number) => void;
  weights: Weights;
  presetIndex: number;
  applyAndSaveWeights: (w: Weights, presetIdx: number) => void;
  homeSort: HomeSort;
  setHomeSortMode: (sort: HomeSort) => void;
  referenceAddress: string;
  setReferenceAddressValue: (addr: string) => void;
  distanceGoodMin: number;
  setDistanceGoodMinValue: (min: number) => void;
  visitDraft: VisitDraft | null;
  setVisitDraft: (draft: VisitDraft | null) => void;
  theme: ThemeMode;
  isDark: boolean;
  setThemeMode: (mode: ThemeMode) => void;
  sidebarCollapsed: boolean;
  toggleSidebarCollapsed: () => void;
  mobileMenuOpen: boolean;
  setMobileMenuOpen: (open: boolean) => void;
  toastMessage: string;
  toastKey: number;
  showToast: (message: string) => void;
  spotlightOpen: boolean;
  openSpotlight: () => void;
  closeSpotlight: () => void;
  roomPickerOpts: RoomPickerOptions | null;
  openRoomPicker: (opts: RoomPickerOptions) => void;
  closeRoomPicker: () => void;
  compareModalIds: [string | number, string | number] | null;
  openCompareModal: (idA: string | number, idB: string | number) => void;
  closeCompareModal: () => void;
  startCompareWith: (baseId: string | number) => void;
  updateCompareSlot: (slot: 0 | 1, id: string | number) => void;
  photoViewer: PhotoViewerState | null;
  openPhotoViewer: (photos: string[], startIndex: number, title: string) => void;
  closePhotoViewer: () => void;
  roomInfoId: string | number | null;
  openRoomInfo: (id: string | number) => void;
  closeRoomInfo: () => void;
  confirmState: ConfirmOptions | null;
  showConfirm: (opts: ConfirmOptions) => void;
  closeConfirm: () => void;
  exportJson: () => void;
  importJson: (file: File) => void;
  resetData: (mode: 'sample' | 'empty') => void;
}

// URL 쿼리 파라미터에서 허용된 화면 이름 목록
const VALID_VIEWS: AppView[] = [
  'home',
  'detail',
  'register',
  'checklist',
  'memo',
  'calendar',
  'weights',
  'compare',
  'settings',
];

// 현재 브라우저 주소(?view=...&id=...)를 읽어 초기 RouteState 복원
function parseRouteFromUrl(): RouteState {
  try {
    const params = new URLSearchParams(window.location.search);
    const v = params.get('view') as AppView | null;
    const id = params.get('id');
    if (v && VALID_VIEWS.includes(v)) {
      return { view: v, id };
    }
  } catch {
    // ignore
  }
  return { view: 'home' };
}

// RouteState를 브라우저 히스토리 URL 문자열로 변환
function buildUrlForRoute(route: RouteState): string {
  if (route.view === 'home') {
    return window.location.pathname;
  }
  const params = new URLSearchParams();
  params.set('view', route.view);
  if (route.id !== undefined && route.id !== null && String(route.id) !== '') {
    params.set('id', String(route.id));
  }
  return `${window.location.pathname}?${params.toString()}`;
}

const AppContext = createContext<AppContextValue | null>(null);

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [route, setRoute] = useState<RouteState>(() => parseRouteFromUrl());
  const [rooms, setRooms] = useState<Room[]>(() => loadRooms());
  const [customCheckItems, setCustomCheckItems] = useState<string[]>(() => loadCheckItems());
  const [weights, setWeights] = useState<Weights>(() => loadWeights());
  const [presetIndex, setPresetIndex] = useState<number>(() => loadSelectedPreset());
  const [homeSort, setHomeSort] = useState<HomeSort>(() => loadHomeSort());
  const [referenceAddress, setReferenceAddress] = useState<string>(() => loadReferenceAddress());
  const [distanceGoodMin, setDistanceGoodMin] = useState<number>(() => loadDistanceGoodMin());
  const [visitDraft, setVisitDraft] = useState<VisitDraft | null>(null);
  const [theme, setTheme] = useState<ThemeMode>(() => getTheme());
  const [isDark, setIsDark] = useState<boolean>(() => applyThemeToDom(getTheme()));
  const [sidebarCollapsed, setSidebarCollapsed] = useState<boolean>(() => {
    try {
      const saved = localStorage.getItem('sidebarCollapsed');
      return saved === null ? window.innerWidth < 1024 : saved === 'true';
    } catch {
      return false;
    }
  });

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [toastMessage, setToastMessage] = useState('');
  const [toastKey, setToastKey] = useState(0);
  const toastTimerRef = useRef<number | null>(null);

  const [spotlightOpen, setSpotlightOpen] = useState(false);
  const [roomPickerOpts, setRoomPickerOpts] = useState<RoomPickerOptions | null>(null);
  const [compareModalIds, setCompareModalIds] = useState<[string | number, string | number] | null>(null);
  const [photoViewer, setPhotoViewer] = useState<PhotoViewerState | null>(null);
  const [roomInfoId, setRoomInfoId] = useState<string | number | null>(null);
  const [confirmState, setConfirmState] = useState<ConfirmOptions | null>(null);

  const showToast = useCallback((message: string) => {
    if (!message) return;
    setToastMessage(message);
    setToastKey((k) => k + 1);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => {
      setToastMessage('');
    }, 2500);
  }, []);

  const navigate = useCallback(
    (view: AppView, id?: string | number | null, replace = false) => {
      const next: RouteState = { view, id: id ?? null };
      setRoute(next);
      setMobileMenuOpen(false);
      const url = buildUrlForRoute(next);
      if (replace) {
        window.history.replaceState(next, '', url);
      } else {
        window.history.pushState(next, '', url);
      }
      window.scrollTo({ top: 0 });
    },
    [],
  );

  const goBack = useCallback(
    (fallbackView: AppView = 'home', fallbackId?: string | number | null) => {
      if (window.history.length > 1) {
        window.history.back();
      } else {
        navigate(fallbackView, fallbackId);
      }
    },
    [navigate],
  );

  // 브라우저 뒤로가기/앞으로가기(popstate) 시 화면 동기화
  useEffect(() => {
    const onPopState = () => {
      setRoute(parseRouteFromUrl());
      setMobileMenuOpen(false);
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  // 선택한 화면 모드(시스템/낮/밤)와 OS 다크모드 변경 감지 동기화
  useEffect(() => {
    setIsDark(applyThemeToDom(theme));
    if (!window.matchMedia) return;
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const onChange = () => {
      if (theme === 'system') {
        setIsDark(applyThemeToDom('system'));
      }
    };
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, [theme]);

  useEffect(() => {
    applyDefaultPalette();
  }, []);

  useEffect(() => {
    document.documentElement.classList.toggle('sidebar-collapsed', sidebarCollapsed);
    try {
      localStorage.setItem('sidebarCollapsed', String(sidebarCollapsed));
    } catch {
      // ignore
    }
  }, [sidebarCollapsed]);

  const setThemeMode = useCallback((mode: ThemeMode) => {
    saveTheme(mode);
    setTheme(mode);
  }, []);

  const toggleSidebarCollapsed = useCallback(() => {
    setSidebarCollapsed((prev) => !prev);
  }, []);

  const setHomeSortMode = useCallback((sort: HomeSort) => {
    saveHomeSort(sort);
    setHomeSort(sort);
  }, []);

  const setReferenceAddressValue = useCallback((addr: string) => {
    const trimmed = addr.trim();
    saveReferenceAddress(trimmed);
    setReferenceAddress(trimmed);
  }, []);

  const setDistanceGoodMinValue = useCallback((min: number) => {
    saveDistanceGoodMin(min);
    setDistanceGoodMin(min);
  }, []);

  const findRoom = useCallback(
    (id: string | number | null | undefined) => {
      if (id === null || id === undefined) return undefined;
      return rooms.find((r) => String(r.id) === String(id));
    },
    [rooms],
  );

  // localStorage 저장에 성공한 경우에만 React 상태 반영 (용량 초과 방지)
  const persistRooms = useCallback((nextRooms: Room[]): boolean => {
    const ok = saveRooms(nextRooms);
    if (ok) {
      setRooms(nextRooms);
    }
    return ok;
  }, []);

  const addRoom = useCallback(
    (roomData: Omit<Room, 'id'>): Room | null => {
      const newRoom: Room = {
        ...roomData,
        id: Date.now(),
        feeItems: Array.isArray(roomData.feeItems) ? [...roomData.feeItems] : [],
        evaluated: false,
        totalScore: null,
      };
      const next = [...rooms, newRoom];
      if (!persistRooms(next)) {
        showToast('저장 공간이 부족해 매물을 저장하지 못했어요. 사진 크기를 줄여서 다시 시도해 주세요.');
        return null;
      }
      return newRoom;
    },
    [persistRooms, rooms, showToast],
  );

  const updateRoom = useCallback(
    (id: string | number, roomData: Partial<Room>): boolean => {
      let found = false;
      const next = rooms.map((r) => {
        if (String(r.id) === String(id)) {
          found = true;
          return {
            ...r,
            ...roomData,
            id: r.id,
            feeItems: Array.isArray(roomData.feeItems) ? [...roomData.feeItems] : r.feeItems || [],
          };
        }
        return r;
      });
      if (!found) {
        showToast('수정할 매물을 찾지 못했어요.');
        return false;
      }
      if (!persistRooms(next)) {
        showToast('저장 공간이 부족해 수정 내용을 저장하지 못했어요.');
        return false;
      }
      return true;
    },
    [persistRooms, rooms, showToast],
  );

  const deleteRoom = useCallback(
    (id: string | number) => {
      const next = rooms.filter((r) => String(r.id) !== String(id));
      persistRooms(next);
    },
    [persistRooms, rooms],
  );

  const toggleLike = useCallback(
    (id: string | number) => {
      const next = rooms.map((r) => (String(r.id) === String(id) ? { ...r, liked: !r.liked } : r));
      persistRooms(next);
    },
    [persistRooms, rooms],
  );

  const toggleClosed = useCallback(
    (id: string | number) => {
      const next = rooms.map((r) => (String(r.id) === String(id) ? { ...r, closed: !r.closed } : r));
      persistRooms(next);
    },
    [persistRooms, rooms],
  );

  const toggleChecklistItem = useCallback(
    (id: string | number, item: string) => {
      const next = rooms.map((r) => {
        if (String(r.id) !== String(id)) return r;
        const checklist = { ...(r.checklist || {}) };
        checklist[item] = !checklist[item];
        return { ...r, checklist };
      });
      persistRooms(next);
    },
    [persistRooms, rooms],
  );

  const saveRoomMemoAndStars = useCallback(
    (
      id: string | number,
      stars: Partial<Record<StarCategory, number>>,
      memo: string,
    ): boolean => {
      const hasRating = STAR_CATEGORIES.some((cat) => (Number(stars[cat]) || 0) > 0);
      let found = false;
      const next = rooms.map((r) => {
        if (String(r.id) === String(id)) {
          found = true;
          return {
            ...r,
            stars: { ...stars },
            memo,
            evaluated: hasRating,
            totalScore: null,
          };
        }
        return r;
      });
      if (!found) return false;
      return persistRooms(next);
    },
    [persistRooms, rooms],
  );

  const addCustomCheckItem = useCallback(
    (text: string): boolean => {
      const trimmed = text.trim();
      if (!trimmed) return false;
      if (customCheckItems.includes(trimmed)) return false;
      const next = [...customCheckItems, trimmed];
      saveCheckItems(next);
      setCustomCheckItems(next);
      return true;
    },
    [customCheckItems],
  );

  const removeCustomCheckItem = useCallback(
    (index: number) => {
      const removed = customCheckItems[index];
      if (removed === undefined) return;
      const nextItems = customCheckItems.filter((_, i) => i !== index);
      saveCheckItems(nextItems);
      setCustomCheckItems(nextItems);
      const nextRooms = rooms.map((r) => {
        if (r.checklist && Object.prototype.hasOwnProperty.call(r.checklist, removed)) {
          const nextCheck = { ...r.checklist };
          delete nextCheck[removed];
          return { ...r, checklist: nextCheck };
        }
        return r;
      });
      persistRooms(nextRooms);
    },
    [customCheckItems, persistRooms, rooms],
  );

  const applyAndSaveWeights = useCallback((w: Weights, presetIdx: number) => {
    saveWeights(w, presetIdx);
    setWeights(w);
    setPresetIndex(presetIdx);
  }, []);

  const openSpotlight = useCallback(() => setSpotlightOpen(true), []);
  const closeSpotlight = useCallback(() => setSpotlightOpen(false), []);
  const openRoomPicker = useCallback((opts: RoomPickerOptions) => setRoomPickerOpts(opts), []);
  const closeRoomPicker = useCallback(() => setRoomPickerOpts(null), []);
  const openCompareModal = useCallback((idA: string | number, idB: string | number) => {
    if (String(idA) === String(idB)) return;
    setCompareModalIds([idA, idB]);
  }, []);
  const closeCompareModal = useCallback(() => setCompareModalIds(null), []);

  const startCompareWith = useCallback(
    (baseId: string | number) => {
      const activeCount = rooms.filter((r) => !r.closed).length;
      if (activeCount < 2) {
        showToast('비교하려면 거래 중인 매물이 2개 이상 있어야 해요.');
        return;
      }
      openRoomPicker({
        title: '비교할 매물 고르기',
        disabledId: baseId,
        disabledText: '지금 보는 매물',
        hideClosed: true,
        onPick: (pickedId) => {
          openCompareModal(baseId, pickedId);
        },
      });
    },
    [openCompareModal, openRoomPicker, rooms, showToast],
  );

  const updateCompareSlot = useCallback((slot: 0 | 1, id: string | number) => {
    setCompareModalIds((prev) => {
      if (!prev) return null;
      return slot === 0 ? [id, prev[1]] : [prev[0], id];
    });
  }, []);

  const openPhotoViewer = useCallback((photos: string[], startIndex: number, title: string) => {
    setPhotoViewer({ photos, startIndex, title });
  }, []);
  const closePhotoViewer = useCallback(() => setPhotoViewer(null), []);
  const openRoomInfo = useCallback((id: string | number) => setRoomInfoId(id), []);
  const closeRoomInfo = useCallback(() => setRoomInfoId(null), []);
  const showConfirm = useCallback((opts: ConfirmOptions) => setConfirmState(opts), []);
  const closeConfirm = useCallback(() => setConfirmState(null), []);

  // 현재 앱 데이터를 JSON 백업 파일(roomlog-data-YYYYMMDD.json)로 다운로드
  const exportJson = useCallback(() => {
    const json = JSON.stringify(buildExportData(), null, 2);
    const d = new Date();
    const filename = `roomlog-data-${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, '0')}${String(
      d.getDate(),
    ).padStart(2, '0')}.json`;
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    showToast('JSON 파일을 저장했어요.');
  }, [showToast]);

  const importJson = useCallback(
    (file: File) => {
      const reader = new FileReader();
      reader.onload = () => {
        try {
          const data = JSON.parse(String(reader.result || ''));
          if (!data || !Array.isArray(data.rooms)) {
            showToast('이 앱에서 저장한 JSON 파일이 아니에요.');
            return;
          }
          persistRooms(data.rooms.map(normalizeRoomAssetUrls));
          if (data.weights && typeof data.weights === 'object') {
            const w: Weights = {
              price: Number(data.weights.price) || 0,
              dist: Number(data.weights.dist) || 0,
              area: Number(data.weights.area) || 0,
              env: Number(data.weights.env) || 0,
            };
            const validSum = WEIGHT_KEYS.reduce((s, k) => s + w[k], 0) > 0;
            const pIdx =
              typeof data.weightPreset === 'number' &&
              data.weightPreset >= 0 &&
              data.weightPreset < WEIGHT_PRESETS.length
                ? data.weightPreset
                : 0;
            saveWeights(validSum ? w : DEFAULT_WEIGHTS, pIdx);
            setWeights(loadWeights());
            setPresetIndex(pIdx);
          }
          if (Array.isArray(data.checkItems)) {
            saveCheckItems(data.checkItems);
            setCustomCheckItems(data.checkItems);
          }
          if (typeof data.homeSort === 'string') {
            saveHomeSort(data.homeSort as HomeSort);
            setHomeSort(loadHomeSort());
          }
          showToast(`매물 ${data.rooms.length}곳을 불러왔어요.`);
        } catch {
          showToast('파일을 읽지 못했어요. JSON 형식을 확인해 주세요.');
        }
      };
      reader.readAsText(file);
    },
    [persistRooms, showToast],
  );

  const resetData = useCallback(
    (mode: 'sample' | 'empty') => {
      try {
        if (mode === 'sample') {
          localStorage.removeItem('rooms');
          localStorage.setItem('roomsSeedVersion', ROOMS_SEED_VERSION);
          setRooms(cloneDefaultRooms());
        } else {
          localStorage.setItem('rooms', '[]');
          localStorage.setItem('roomsSeedVersion', ROOMS_SEED_VERSION);
          setRooms([]);
        }
        localStorage.removeItem('weights');
        localStorage.removeItem('weightPreset');
        localStorage.removeItem('checkItems');
        setWeights({ ...DEFAULT_WEIGHTS });
        setPresetIndex(0);
        setCustomCheckItems([]);
      } catch {
        // ignore
      }
      showToast(
        mode === 'sample'
          ? '처음 예시 매물과 기본 가중치로 되돌렸어요.'
          : '매물을 모두 지우고 가중치를 기본값으로 되돌렸어요.',
      );
    },
    [showToast],
  );

  // 전역 단축키: Ctrl/Cmd+K로 빠른 매물 검색 열기, Esc로 모바일 메뉴 닫기
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && (e.key === 'k' || e.key === 'K')) {
        e.preventDefault();
        setSpotlightOpen((prev) => !prev);
      } else if (e.key === 'Escape') {
        setMobileMenuOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  // 숫자 입력칸에 포커스가 있을 때 마우스 휠로 값이 실수로 바뀌지 않도록 방지
  useEffect(() => {
    const onWheel = (e: WheelEvent) => {
      const active = document.activeElement as HTMLInputElement | null;
      if (active && active.type === 'number' && e.target === active) {
        active.blur();
      }
    };
    document.addEventListener('wheel', onWheel, { passive: true });
    return () => document.removeEventListener('wheel', onWheel);
  }, []);

  const value = useMemo<AppContextValue>(
    () => ({
      route,
      navigate,
      goBack,
      rooms,
      findRoom,
      addRoom,
      updateRoom,
      deleteRoom,
      toggleLike,
      toggleClosed,
      toggleChecklistItem,
      saveRoomMemoAndStars,
      customCheckItems,
      addCustomCheckItem,
      removeCustomCheckItem,
      weights,
      presetIndex,
      applyAndSaveWeights,
      homeSort,
      setHomeSortMode,
      referenceAddress,
      setReferenceAddressValue,
      distanceGoodMin,
      setDistanceGoodMinValue,
      visitDraft,
      setVisitDraft,
      theme,
      isDark,
      setThemeMode,
      sidebarCollapsed,
      toggleSidebarCollapsed,
      mobileMenuOpen,
      setMobileMenuOpen,
      toastMessage,
      toastKey,
      showToast,
      spotlightOpen,
      openSpotlight,
      closeSpotlight,
      roomPickerOpts,
      openRoomPicker,
      closeRoomPicker,
      compareModalIds,
      openCompareModal,
      closeCompareModal,
      startCompareWith,
      updateCompareSlot,
      photoViewer,
      openPhotoViewer,
      closePhotoViewer,
      roomInfoId,
      openRoomInfo,
      closeRoomInfo,
      confirmState,
      showConfirm,
      closeConfirm,
      exportJson,
      importJson,
      resetData,
    }),
    [
      route,
      navigate,
      goBack,
      rooms,
      findRoom,
      addRoom,
      updateRoom,
      deleteRoom,
      toggleLike,
      toggleClosed,
      toggleChecklistItem,
      saveRoomMemoAndStars,
      customCheckItems,
      addCustomCheckItem,
      removeCustomCheckItem,
      weights,
      presetIndex,
      applyAndSaveWeights,
      homeSort,
      setHomeSortMode,
      referenceAddress,
      setReferenceAddressValue,
      distanceGoodMin,
      setDistanceGoodMinValue,
      visitDraft,
      theme,
      isDark,
      setThemeMode,
      sidebarCollapsed,
      toggleSidebarCollapsed,
      mobileMenuOpen,
      toastMessage,
      toastKey,
      showToast,
      spotlightOpen,
      openSpotlight,
      closeSpotlight,
      roomPickerOpts,
      openRoomPicker,
      closeRoomPicker,
      compareModalIds,
      openCompareModal,
      closeCompareModal,
      startCompareWith,
      updateCompareSlot,
      photoViewer,
      openPhotoViewer,
      closePhotoViewer,
      roomInfoId,
      openRoomInfo,
      closeRoomInfo,
      confirmState,
      showConfirm,
      closeConfirm,
      exportJson,
      importJson,
      resetData,
    ],
  );

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
