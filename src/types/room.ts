/**
 * 룸로그(ROOMLOG) 전역 타입 정의
 * - 매물(Room), 가중치(Weights), 필터/정렬 옵션, 화면 라우트 등 앱 전체에서 공유하는 데이터 구조입니다.
 */

// 거래 형태 및 선택형 옵션 타입
export type DealType = '월세' | '전세';
export type Choice3 = 'O' | 'X' | '미확인';
export type DirectionType = '남' | '동' | '서' | '북' | '미확인';

// 현장 별점 평가 항목 (4가지) & 점수 가중치 키
export type StarCategory = '채광' | '방음' | '수압' | '청결';
export type WeightKey = 'price' | 'dist' | 'area' | 'env';

// 화면 테마 / 홈 필터 / 홈 정렬 기준
export type ThemeMode = 'system' | 'light' | 'dark';
export type HomeFilter = 'all' | 'done' | 'pending' | 'liked' | 'closed';
export type HomeSort = 'score' | 'visit' | 'price' | 'dist' | 'area' | 'latest';

// 캘린더에서 '+ 일정 추가 -> 새 매물 등록'으로 넘길 때 사용하는 임시 방문 일정 초안
export interface VisitDraft {
  visitDate: string;
  visitTime?: string;
}

// 앱 내 페이지 뷰 이름
export type AppView =
  | 'home'
  | 'detail'
  | 'register'
  | 'checklist'
  | 'memo'
  | 'calendar'
  | 'weights'
  | 'compare'
  | 'settings';

// URL 쿼리(?view=...&id=...)와 동기화되는 라우트 상태
export interface RouteState {
  view: AppView;
  id?: string | number | null;
}

// 개별 매물 데이터 구조
export interface Room {
  id: number | string;
  name: string;
  address?: string;
  visitDate?: string; // YYYY-MM-DD 형식 방문 예정일
  visitTime?: string; // HH:mm 형식 방문 시간
  dealType?: DealType;
  deposit: number; // 보증금 또는 전세금 (만원)
  rent: number; // 월세 (만원, 전세일 때는 0)
  fee: number; // 관리비 (만원)
  area: number; // 전용면적 (㎡)
  floor?: number;
  totalFloor?: number;
  rooms?: number;
  baths?: number;
  age?: number; // 건물 연식 (년차)
  direction?: string;
  pet?: string;
  parking?: string;
  moveIn?: string; // 입주 가능일 (YYYY-MM-DD)
  moveNego?: boolean; // 입주일 협의 가능 여부
  moveNow?: boolean; // 즉시 입주 가능 여부
  agent?: string; // 중개사 이름
  phone?: string; // 중개사 연락처
  safety?: string; // 대출/보증보험/등기 관련 안전 메모
  feature?: string; // 한 줄 특징
  time: number; // 기본 이동 시간 (분, 기준 주소 미설정 시 사용)
  feeItems?: string[]; // 관리비 포함 항목 (수도, 전기 등)
  etc?: string; // 기타 참고 메모
  photo?: string; // 대표 사진 (목록/카드 썸네일)
  photos?: string[]; // 전체 사진 목록 (최대 5장)
  stars?: Partial<Record<StarCategory, number>>; // 현장 별점
  memo?: string; // 현장 방문 메모
  checklist?: Record<string, boolean>; // 체크리스트 항목별 완료 여부
  evaluated?: boolean; // 별점 입력 완료 여부
  totalScore?: number | null; // 동적 계산용(참고 필드)
  liked?: boolean; // 찜 여부
  closed?: boolean; // 거래완료 처리 여부
}

// 4가지 평가 항목별 비중 (%)
export type Weights = Record<WeightKey, number>;

// 추천 가중치 프리셋 카드 정보
export interface WeightPreset {
  name: string;
  desc: string;
  w: Weights;
}

// 체크리스트 단계별 그룹 (방문 전 / 현장 확인 / 계약 전)
export interface ChecklistGroup {
  title: string;
  items: string[];
}

// 매물 1곳의 항목별 점수(0~100), 가중치 반영 기여 점수, 총점
export interface ScoreParts {
  item: Weights;
  contrib: Weights;
  total: number;
}

// JSON 내보내기/불러오기 파일 스키마
export interface ExportData {
  app: string;
  version: number;
  exportedAt: string;
  rooms: Room[];
  weights: Weights;
  weightPreset: number | null;
  checkItems: string[];
  homeSort: string;
}
