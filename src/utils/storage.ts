/**
 * 포맷팅 및 localStorage 영속 저장 유틸리티
 * - 금액·시간·전화번호 포맷팅, 전월세 환산 비용 계산,
 *   시드 데이터 버전 마이그레이션, 테마/가중치 저장을 담당합니다.
 */
import {
  DEFAULT_ROOMS_DATA,
  DEFAULT_WEIGHTS,
  OLD_CHECK_NAMES,
  STAR_CATEGORIES,
  WEIGHT_KEYS,
  WEIGHT_PRESETS,
} from '../data/defaults';
import type {
  ExportData,
  HomeSort,
  Room,
  ThemeMode,
  Weights,
} from '../types/room';

// 보증금·전세금을 월 비용으로 환산할 때 적용하는 연 이율 (연 5%)
export const JEONSE_RATE = 0.05;

// 정적 이미지·아이콘 경로(/assets/..., /img/..., /src/assets/...)를 현재 배포 경로에 맞는 상대 경로(./...)로 통일
export function resolveAssetUrl(path?: string): string {
  if (!path) return '';
  const migrated = path
    .replace(/^(\.?\/assets)\/(?:aistudio|room_log)\/image_33370e47\.png$/, '$1/logo.png')
    .replace(/^(\.?\/assets)\/(?:aistudio|room_log)\//, '$1/rooms/');
  if (
    migrated.startsWith('./') ||
    migrated.startsWith('data:') ||
    migrated.startsWith('blob:') ||
    migrated.startsWith('http://') ||
    migrated.startsWith('https://')
  ) {
    return migrated;
  }
  if (migrated.startsWith('/')) {
    return `.${migrated}`;
  }
  return migrated;
}

// 매물 객체 내 대표 사진 및 사진 배열의 경로를 상대 경로로 정규화
export function normalizeRoomAssetUrls(room: Room): Room {
  const nextPhoto = room.photo ? resolveAssetUrl(room.photo) : room.photo;
  const nextPhotos = Array.isArray(room.photos)
    ? room.photos.map((p) => resolveAssetUrl(p))
    : room.photos;
  if (nextPhoto === room.photo && !Array.isArray(room.photos)) {
    return room;
  }
  return {
    ...room,
    ...(nextPhoto !== undefined ? { photo: nextPhoto } : {}),
    ...(nextPhotos !== undefined ? { photos: nextPhotos } : {}),
  };
}

export function hasStarRating(room: Room | null | undefined): boolean {
  if (!room || !room.stars) return false;
  return Object.values(room.stars).some((v) => Number(v) > 0);
}

export function isJeonse(room: Room | null | undefined): boolean {
  return Boolean(room) && room?.dealType === '전세';
}

// 만원 단위 숫자를 '1억 2,400' 형태의 읽기 쉬운 한글 금액으로 변환
export function formatManwon(n: number | string | undefined): string {
  const num = Number(n) || 0;
  if (num >= 10000) {
    const eok = Math.floor(num / 10000);
    const rest = num % 10000;
    return `${eok}억${rest ? ' ' + rest.toLocaleString('ko-KR') : ''}`;
  }
  return num.toLocaleString('ko-KR');
}

export function formatPrice(room: Room): string {
  if (isJeonse(room)) {
    return `전세 ${formatManwon(room.deposit)}`;
  }
  return `보증금 ${formatManwon(room.deposit)} / 월세 ${(Number(room.rent) || 0).toLocaleString('ko-KR')}`;
}

// 보증금 환산 월액(연 5% ÷ 12) + 월세 + 관리비로 '한 달 실질 주거 비용' 산출
export function monthlyCost(room: Room): number {
  const deposit = Number(room.deposit) || 0;
  const fee = Number(room.fee) || 0;
  const depositMonthly = (deposit * JEONSE_RATE) / 12;
  if (isJeonse(room)) {
    return depositMonthly + fee;
  }
  return depositMonthly + (Number(room.rent) || 0) + fee;
}

// '14:30' 형식 시간을 '오후 2:30' 형태로 변환
export function formatVisitTime(time?: string): string {
  if (!time) return '';
  const h = Number(time.slice(0, 2));
  const m = time.slice(3, 5);
  return `${h < 12 ? '오전 ' : '오후 '}${h % 12 === 0 ? 12 : h % 12}:${m}`;
}

// 전화번호 입력 시 하이픈(-) 자동 포맷팅
export function formatPhone(value: string): string {
  const n = String(value).replace(/[^0-9]/g, '').slice(0, 11);
  if (n.startsWith('02')) {
    if (n.length <= 2) return n;
    if (n.length <= 5) return `${n.slice(0, 2)}-${n.slice(2)}`;
    if (n.length <= 9) return `${n.slice(0, 2)}-${n.slice(2, n.length - 4)}-${n.slice(n.length - 4)}`;
    return `${n.slice(0, 2)}-${n.slice(2, 6)}-${n.slice(6, 10)}`;
  }
  if (n.length === 8 && n.charAt(0) === '1') {
    return `${n.slice(0, 4)}-${n.slice(4)}`;
  }
  if (n.length <= 3) return n;
  if (n.length <= 6) return `${n.slice(0, 3)}-${n.slice(3)}`;
  if (n.length <= 10) return `${n.slice(0, 3)}-${n.slice(3, n.length - 4)}-${n.slice(n.length - 4)}`;
  return `${n.slice(0, 3)}-${n.slice(3, 7)}-${n.slice(7)}`;
}

// 구버전 체크리스트 항목명을 최신 항목명으로 이관
export function upgradeChecklist(room: Room): Room {
  if (!room || !room.checklist) return room;
  const nextChecklist = { ...room.checklist };
  Object.keys(OLD_CHECK_NAMES).forEach((oldName) => {
    if (nextChecklist[oldName]) {
      nextChecklist[OLD_CHECK_NAMES[oldName]] = true;
    }
    delete nextChecklist[oldName];
  });
  return { ...room, checklist: nextChecklist };
}

// 방문 날짜만 있고 시간 필드가 없던 기존 샘플 매물에 기본 방문 시간 보충
export function addSampleVisitTime(room: Room): Room {
  if (room && room.visitTime === undefined && room.visitDate) {
    const sample = DEFAULT_ROOMS_DATA.find(
      (r) => String(r.id) === String(room.id) && r.visitDate === room.visitDate,
    );
    if (sample?.visitTime) {
      return { ...room, visitTime: sample.visitTime };
    }
  }
  return room;
}

// 기본 매물 목록을 깊은 복사(배열/객체 참조 분리)하여 반환
export function cloneDefaultRooms(): Room[] {
  return DEFAULT_ROOMS_DATA.map((room) => ({
    ...room,
    feeItems: Array.isArray(room.feeItems) ? [...room.feeItems] : [],
    photos: Array.isArray(room.photos) ? [...room.photos] : [],
    stars: room.stars ? { ...room.stars } : undefined,
    checklist: room.checklist ? { ...room.checklist } : {},
  }));
}

// 현재 기본 매물 시드 버전 (초기 매물 구성/사진이 바뀔 때 갱신)
export const ROOMS_SEED_VERSION = '2026-12-real3-photos3';
const LEGACY_SAMPLE_IDS = new Set([
  '1',
  '2',
  '3',
  '4',
  '5',
  '6',
  '7',
  '8',
  '9',
  '10',
  '11',
  '12',
  '13',
  '14',
  '15',
  '16',
  'danggeun01',
  'danggeun02',
  'danggeun03',
]);

// localStorage에서 매물 목록을 불러오고, 구버전 시드 데이터는 안전하게 마이그레이션
export function loadRooms(): Room[] {
  try {
    const raw = localStorage.getItem('rooms');
    if (raw === null) {
      localStorage.setItem('roomsSeedVersion', ROOMS_SEED_VERSION);
      return cloneDefaultRooms();
    }
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      const normalized = parsed
        .map(upgradeChecklist)
        .map(addSampleVisitTime)
        .map(normalizeRoomAssetUrls);
      const seedVersion = localStorage.getItem('roomsSeedVersion');
      // 사진이 비어 있던 이전 real3 버전 사용자는 기존 기록을 보존하면서 사진만 채워 넣음
      if (
        seedVersion === '2026-12-real3' ||
        seedVersion === '2026-12-real3-photos1' ||
        seedVersion === '2026-12-real3-photos2'
      ) {
        const defaultMap = new Map(
          cloneDefaultRooms().map((r) => [String(r.id), r]),
        );
        const patched = normalized.map((r) => {
          const def = defaultMap.get(String(r.id));
          if (
            def &&
            def.photo &&
            !r.photo &&
            (!Array.isArray(r.photos) || r.photos.length === 0)
          ) {
            return {
              ...r,
              photo: def.photo,
              photos: [...(def.photos || [def.photo])],
            };
          }
          return r;
        });
        localStorage.setItem('rooms', JSON.stringify(patched));
        localStorage.setItem('roomsSeedVersion', ROOMS_SEED_VERSION);
        return patched;
      }
      // 그 이전 구버전 샘플 사용자는 사용자가 직접 등록한 매물은 남기고 기본 샘플만 교체
      if (seedVersion !== ROOMS_SEED_VERSION) {
        const customRooms = normalized.filter((r) => !LEGACY_SAMPLE_IDS.has(String(r.id)));
        const migrated = [...cloneDefaultRooms(), ...customRooms];
        localStorage.setItem('rooms', JSON.stringify(migrated));
        localStorage.setItem('roomsSeedVersion', ROOMS_SEED_VERSION);
        return migrated;
      }
      return normalized;
    }
  } catch {
    // JSON 파싱 실패 시 기본 매물로 복구
  }
  return cloneDefaultRooms();
}

export function saveRooms(rooms: Room[]): boolean {
  try {
    localStorage.setItem('rooms', JSON.stringify(rooms));
    localStorage.setItem('roomsSeedVersion', ROOMS_SEED_VERSION);
    return true;
  } catch {
    return false;
  }
}

export function loadCheckItems(): string[] {
  try {
    const parsed = JSON.parse(localStorage.getItem('checkItems') || 'null');
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveCheckItems(items: string[]): void {
  try {
    localStorage.setItem('checkItems', JSON.stringify(items));
  } catch {
    // ignore
  }
}

// 가중치를 5% 단위로 반올림하되, 네 항목의 합계가 정확히 100%가 되도록 보정
export function roundTo100(values: Weights): Weights {
  const step = 5;
  const rounded: Weights = { price: 0, dist: 0, area: 0, env: 0 };
  let total = 0;
  WEIGHT_KEYS.forEach((key) => {
    rounded[key] = Math.round(values[key] / step) * step;
    total += rounded[key];
  });
  let diff = 100 - total;
  const order = [...WEIGHT_KEYS].sort((a, b) => values[b] - values[a]);
  let i = 0;
  while (diff !== 0 && i < 40) {
    const key = order[i % order.length];
    if (diff > 0) {
      rounded[key] += step;
      diff -= step;
    } else if (rounded[key] >= step) {
      rounded[key] -= step;
      diff += step;
    }
    i += 1;
  }
  return rounded;
}

// 임의 숫자로 저장된 가중치를 합계 100% 비율로 변환
export function toPercentWeights(raw: Partial<Weights>): Weights {
  const sum = WEIGHT_KEYS.reduce(
    (acc, key) => acc + Math.max(0, Number(raw[key]) || 0),
    0,
  );
  if (sum <= 0) return { ...DEFAULT_WEIGHTS };
  const result: Weights = { price: 0, dist: 0, area: 0, env: 0 };
  WEIGHT_KEYS.forEach((key) => {
    result[key] = (Math.max(0, Number(raw[key]) || 0) / sum) * 100;
  });
  return roundTo100(result);
}

export function loadWeights(): Weights {
  try {
    const parsed = JSON.parse(localStorage.getItem('weights') || 'null');
    if (parsed && typeof parsed === 'object') {
      return toPercentWeights({ ...DEFAULT_WEIGHTS, ...parsed });
    }
  } catch {
    // ignore
  }
  return { ...DEFAULT_WEIGHTS };
}

export function loadRawWeights(): Weights {
  const weights: Weights = { price: 8, dist: 6, area: 3, env: 3 };
  try {
    const parsed = JSON.parse(localStorage.getItem('weights') || 'null');
    if (parsed && typeof parsed === 'object') {
      return { ...weights, ...parsed };
    }
  } catch {
    // ignore
  }
  return weights;
}

export function saveWeights(weights: Weights, presetIndex?: number): void {
  try {
    localStorage.setItem('weights', JSON.stringify(weights));
    if (typeof presetIndex === 'number') {
      localStorage.setItem('weightPreset', String(presetIndex));
    }
  } catch {
    // ignore
  }
}

export function loadSelectedPreset(): number {
  try {
    const raw = localStorage.getItem('weightPreset');
    if (raw !== null) {
      const n = Number(raw);
      if (n >= 0 && n < WEIGHT_PRESETS.length) return n;
    }
  } catch {
    // ignore
  }
  return 0;
}

export function getTheme(): ThemeMode {
  try {
    const t = localStorage.getItem('theme');
    if (t === 'light' || t === 'dark' || t === 'system') return t;
  } catch {
    // ignore
  }
  return 'system';
}

export function saveTheme(mode: ThemeMode): void {
  try {
    localStorage.setItem('theme', mode);
  } catch {
    // ignore
  }
}

// DOM에 라이트/다크 테마 클래스와 파비콘 반영
export function applyThemeToDom(mode: ThemeMode): boolean {
  const systemDark =
    typeof window !== 'undefined' &&
    window.matchMedia &&
    window.matchMedia('(prefers-color-scheme: dark)').matches;
  const dark = mode === 'dark' || (mode === 'system' && systemDark);
  document.documentElement.classList.toggle('dark', dark);
  const fav = document.querySelector('link[rel="icon"]');
  if (fav) {
    fav.setAttribute('href', './assets/logo.png');
  }
  return dark;
}

export function applyDefaultPalette(): void {
  if (typeof document !== 'undefined') {
    document.documentElement.setAttribute('data-palette', 'intercom');
  }
  try {
    localStorage.removeItem('palette');
  } catch {
    // ignore
  }
}

export function loadReferenceAddress(): string {
  try {
    return localStorage.getItem('referenceAddress') || '';
  } catch {
    return '';
  }
}

export function saveReferenceAddress(addr: string): void {
  try {
    localStorage.setItem('referenceAddress', addr);
  } catch {
    // ignore
  }
}

export function loadDistanceGoodMin(): number {
  try {
    const n = Number(localStorage.getItem('distanceGoodMin'));
    if (n >= 5 && n <= 60) return n;
  } catch {
    // ignore
  }
  return 15;
}

export function saveDistanceGoodMin(min: number): void {
  try {
    localStorage.setItem('distanceGoodMin', String(min));
  } catch {
    // ignore
  }
}

export function loadHomeSort(): HomeSort {
  try {
    const s = localStorage.getItem('homeSort');
    if (s === 'score' || s === 'visit' || s === 'price' || s === 'dist' || s === 'area' || s === 'latest') {
      return s;
    }
  } catch {
    // ignore
  }
  return 'score';
}

export function saveHomeSort(sort: HomeSort): void {
  try {
    localStorage.setItem('homeSort', sort);
  } catch {
    // ignore
  }
}

export function loadMemoSelectedRoomId(): string | null {
  try {
    return localStorage.getItem('memoSelectedRoomId');
  } catch {
    return null;
  }
}

export function saveMemoSelectedRoomId(id: string | number): void {
  try {
    localStorage.setItem('memoSelectedRoomId', String(id));
  } catch {
    // ignore
  }
}

// 4개 항목 전체 기준 평균 (미입력 항목은 0점으로 포함)
export function calcStarAverage(room: Room): number {
  const vals = STAR_CATEGORIES.map((cat) => Number(room.stars?.[cat]) || 0);
  return vals.reduce((a, b) => a + b, 0) / STAR_CATEGORIES.length;
}

// 실제로 점수가 매겨진 항목들만 평균 계산
export function calcActiveStarAverage(room: Room): number {
  const vals = Object.values(room.stars || {})
    .map((v) => Number(v) || 0)
    .filter((v) => v > 0);
  if (!vals.length) return 0;
  return vals.reduce((a, b) => a + b, 0) / vals.length;
}

// JSON 백업 파일 생성용 데이터 직렬화 객체 구성
export function buildExportData(): ExportData {
  const readJson = <T,>(key: string, fallback: T): T => {
    try {
      const parsed = JSON.parse(localStorage.getItem(key) || 'null');
      return parsed === null ? fallback : parsed;
    } catch {
      return fallback;
    }
  };
  return {
    app: '룸로그',
    version: 2,
    exportedAt: new Date().toISOString(),
    rooms: loadRooms(),
    weights: readJson<Weights>('weights', { price: 8, dist: 6, area: 3, env: 3 }),
    weightPreset: readJson<number | null>('weightPreset', null),
    checkItems: readJson<string[]>('checkItems', []),
    homeSort: localStorage.getItem('homeSort') || 'score',
  };
}
