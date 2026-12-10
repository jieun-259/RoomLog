/**
 * 주소 좌표 변환 및 거리/간략 지도 투영 유틸리티
 * - 외부 지도 API 없이도 주소 키워드를 기반으로 대략적인 위경도, 생활권 구역, 이동 시간, SVG 좌표를 계산합니다.
 */
import type { Room } from '../types/room';

// 간략 지도에 표시할 생활권 구역 ID
export type MapZoneId =
  | 'hwagok'
  | 'noryangjin'
  | 'heukseok'
  | 'sangdo'
  | 'sindaebang'
  | 'bongcheon'
  | 'sadang';

export interface GeoPoint {
  lat: number;
  lng: number;
  zone: MapZoneId;
  zoneLabel: string;
  matchedLabel: string;
  isCoreArea: boolean;
}

export interface DistanceEstimate {
  distanceKm: number;
  minutes: number;
  mode: '도보' | '이동';
  fromReference: boolean;
}

export interface ZoneMeta {
  id: MapZoneId;
  label: string;
  cx: number; // 간략 지도 SVG 가로 좌표 (0~800)
  cy: number; // 간략 지도 SVG 세로 좌표 (0~480)
  lat: number;
  lng: number;
}

// 간략 지도 위 구역별 중심 좌표 및 실제 위경도
export const MAP_ZONES: ZoneMeta[] = [
  { id: 'hwagok', label: '화곡·까치산', cx: 78, cy: 145, lat: 37.5356, lng: 126.8467 },
  { id: 'noryangjin', label: '노량진·대방', cx: 195, cy: 118, lat: 37.5138, lng: 126.935 },
  { id: 'heukseok', label: '흑석·중앙대', cx: 525, cy: 112, lat: 37.5082, lng: 126.963 },
  { id: 'sindaebang', label: '신대방', cx: 145, cy: 255, lat: 37.4995, lng: 126.925 },
  { id: 'sangdo', label: '상도·숭실대', cx: 390, cy: 235, lat: 37.4995, lng: 126.951 },
  { id: 'bongcheon', label: '봉천·신림', cx: 295, cy: 382, lat: 37.4825, lng: 126.942 },
  { id: 'sadang', label: '사당·이수', cx: 655, cy: 328, lat: 37.4815, lng: 126.982 },
];

// 홈 화면 '거리 기준' 빠른 선택 버튼 목록
export const REFERENCE_PRESETS = [
  { label: '숭실대입구역', address: '서울 동작구 숭실대입구역' },
  { label: '중앙대 정문', address: '서울 동작구 흑석로 중앙대학교' },
  { label: '서울대입구역', address: '서울 관악구 서울대입구역' },
  { label: '여의도역', address: '서울 영등포구 여의도역' },
  { label: '강남역', address: '서울 강남구 강남역' },
] as const;

interface AnchorEntry {
  keywords: string[];
  lat: number;
  lng: number;
  zone: MapZoneId;
  zoneLabel: string;
  label: string;
  isCoreArea: boolean;
}

// 주소나 역 이름 문자열에서 위치를 추론할 기준 거점(앵커) 목록
const ANCHORS: AnchorEntry[] = [
  {
    keywords: ['숭실대입구', '숭실대', '상도로 369', '상도로369'],
    lat: 37.4963,
    lng: 126.9536,
    zone: 'sangdo',
    zoneLabel: '상도·숭실대',
    label: '숭실대입구역',
    isCoreArea: true,
  },
  {
    keywords: ['상도역', '상도로 123', '상도로 55', '상도로', '상도동', '상도'],
    lat: 37.5028,
    lng: 126.9479,
    zone: 'sangdo',
    zoneLabel: '상도·숭실대',
    label: '상도역',
    isCoreArea: true,
  },
  {
    keywords: ['흑석한강로', '흑석역', '흑석로 102', '중앙대', '흑석로', '흑석동', '흑석'],
    lat: 37.5082,
    lng: 126.9635,
    zone: 'heukseok',
    zoneLabel: '흑석·중앙대',
    label: '흑석역·중앙대',
    isCoreArea: true,
  },
  {
    keywords: ['노량진역', '노량진로', '노량진동', '노량진'],
    lat: 37.5142,
    lng: 126.9424,
    zone: 'noryangjin',
    zoneLabel: '노량진·대방',
    label: '노량진역',
    isCoreArea: true,
  },
  {
    keywords: ['여의대방로', '대방역', '대방동길', '대방동', '대방'],
    lat: 37.5133,
    lng: 126.9263,
    zone: 'noryangjin',
    zoneLabel: '노량진·대방',
    label: '대방역',
    isCoreArea: true,
  },
  {
    keywords: ['신대방삼거리', '신대방역', '신대방길', '신대방동', '신대방'],
    lat: 37.4995,
    lng: 126.9255,
    zone: 'sindaebang',
    zoneLabel: '신대방',
    label: '신대방',
    isCoreArea: true,
  },
  {
    keywords: ['이수역', '총신대', '동작대로'],
    lat: 37.4864,
    lng: 126.9821,
    zone: 'sadang',
    zoneLabel: '사당·이수',
    label: '이수역',
    isCoreArea: true,
  },
  {
    keywords: ['사당역', '사당로', '사당동', '사당'],
    lat: 37.4765,
    lng: 126.9816,
    zone: 'sadang',
    zoneLabel: '사당·이수',
    label: '사당역',
    isCoreArea: true,
  },
  {
    keywords: ['서울대입구', '샤로수', '관악로', '서울대', '청룡길', '봉천역', '봉천동', '봉천'],
    lat: 37.4816,
    lng: 126.9495,
    zone: 'bongcheon',
    zoneLabel: '봉천·신림',
    label: '봉천·서울대입구',
    isCoreArea: true,
  },
  {
    keywords: ['신림역', '신림로', '신림동', '신림'],
    lat: 37.4842,
    lng: 126.9297,
    zone: 'bongcheon',
    zoneLabel: '봉천·신림',
    label: '신림역',
    isCoreArea: true,
  },
  {
    keywords: ['초록마을로24길'],
    lat: 37.5378,
    lng: 126.8442,
    zone: 'hwagok',
    zoneLabel: '화곡·까치산',
    label: '화곡4동·초록마을로',
    isCoreArea: false,
  },
  {
    keywords: ['초록마을로30길'],
    lat: 37.5392,
    lng: 126.8465,
    zone: 'hwagok',
    zoneLabel: '화곡·까치산',
    label: '화곡4동·초록마을로',
    isCoreArea: false,
  },
  {
    keywords: ['강서로18길'],
    lat: 37.5326,
    lng: 126.8448,
    zone: 'hwagok',
    zoneLabel: '화곡·까치산',
    label: '까치산역·강서로',
    isCoreArea: false,
  },
  {
    keywords: ['초록마을로', '까치산역', '까치산', '화곡동', '화곡', '강서구', '강서로'],
    lat: 37.5356,
    lng: 126.8467,
    zone: 'hwagok',
    zoneLabel: '화곡·까치산',
    label: '화곡·까치산',
    isCoreArea: false,
  },
  // External Seoul major hubs
  {
    keywords: ['여의도역', '여의도', '국회의사당'],
    lat: 37.5216,
    lng: 126.9242,
    zone: 'noryangjin',
    zoneLabel: '여의도',
    label: '여의도역',
    isCoreArea: false,
  },
  {
    keywords: ['강남역', '강남대로', '테헤란로', '강남'],
    lat: 37.4979,
    lng: 127.0276,
    zone: 'sadang',
    zoneLabel: '강남',
    label: '강남역',
    isCoreArea: false,
  },
  {
    keywords: ['교대역', '서초', '방배'],
    lat: 37.4934,
    lng: 127.0141,
    zone: 'sadang',
    zoneLabel: '서초·교대',
    label: '교대역',
    isCoreArea: false,
  },
  {
    keywords: ['신촌', '이대', '연세대', '서강대'],
    lat: 37.5551,
    lng: 126.9369,
    zone: 'noryangjin',
    zoneLabel: '신촌',
    label: '신촌역',
    isCoreArea: false,
  },
  {
    keywords: ['홍대입구', '홍대', '합정', '마포'],
    lat: 37.5572,
    lng: 126.9244,
    zone: 'noryangjin',
    zoneLabel: '홍대',
    label: '홍대입구역',
    isCoreArea: false,
  },
  {
    keywords: ['서울역', '용산역', '용산', '남영'],
    lat: 37.5298,
    lng: 126.9648,
    zone: 'heukseok',
    zoneLabel: '용산·서울역',
    label: '용산·서울역',
    isCoreArea: false,
  },
  {
    keywords: ['구로디지털', '가산디지털', '구로', '금천'],
    lat: 37.4852,
    lng: 126.9014,
    zone: 'sindaebang',
    zoneLabel: '구로·가산',
    label: '구로디지털단지역',
    isCoreArea: false,
  },
  {
    keywords: ['광화문', '시청', '종로', '을지로'],
    lat: 37.5704,
    lng: 126.9769,
    zone: 'heukseok',
    zoneLabel: '도심',
    label: '광화문·시청',
    isCoreArea: false,
  },
  {
    keywords: ['건대', '성수', '왕십리', '한양대'],
    lat: 37.5404,
    lng: 127.0692,
    zone: 'sadang',
    zoneLabel: '성수·건대',
    label: '건대입구역',
    isCoreArea: false,
  },
  {
    keywords: ['선릉', '삼성', '역삼', '잠실'],
    lat: 37.5045,
    lng: 127.0489,
    zone: 'sadang',
    zoneLabel: '삼성·선릉',
    label: '선릉역',
    isCoreArea: false,
  },
];

// 같은 동네 매물끼리 핀이 완전히 겹치지 않도록 주소 문자열 기반 고정 해시값 생성
function hashString(str: string): number {
  let h = 2166136261;
  for (let i = 0; i < str.length; i += 1) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}

// 주소나 매물 이름에서 가장 구체적으로 일치하는 거점 좌표를 찾고 미세 오프셋 적용
export function resolveAddressGeo(addressOrName: string): GeoPoint {
  const clean = (addressOrName || '').trim();
  const normalized = clean.replace(/\s+/g, '');

  let matched: AnchorEntry | null = null;
  let bestLen = -1;

  for (const anchor of ANCHORS) {
    for (const kw of anchor.keywords) {
      const kwNorm = kw.replace(/\s+/g, '');
      // 더 길고 구체적인 도로명·지명 키워드를 우선 매칭
      if (normalized.includes(kwNorm) && kwNorm.length > bestLen) {
        bestLen = kwNorm.length;
        matched = anchor;
      }
    }
  }

  // 주소별 일관된 미세 위치 분산 (새로고침해도 같은 자리에 유지)
  const hash = hashString(clean || 'default');
  const dLat = (((hash % 100) / 100) - 0.5) * 0.0055;
  const dLng = ((((Math.floor(hash / 100)) % 100) / 100) - 0.5) * 0.0065;

  if (matched) {
    return {
      lat: matched.lat + dLat,
      lng: matched.lng + dLng,
      zone: matched.zone,
      zoneLabel: matched.zoneLabel,
      matchedLabel: matched.label,
      isCoreArea: matched.isCoreArea,
    };
  }

  // 매칭되는 키워드가 없을 경우 동작/관악권 기본 범위 내로 배치
  return {
    lat: 37.498 + dLat * 2.5,
    lng: 126.95 + dLng * 2.5,
    zone: 'sangdo',
    zoneLabel: '기타 지역',
    matchedLabel: clean || '위치',
    isCoreArea: true,
  };
}

// 두 위경도 좌표 사이의 직선 거리(km) 계산 (Haversine 공식)
export function haversineKm(a: { lat: number; lng: number }, b: { lat: number; lng: number }): number {
  const R = 6371;
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const sinLat = Math.sin(dLat / 2);
  const sinLng = Math.sin(dLng / 2);
  const h =
    sinLat * sinLat +
    Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * sinLng * sinLng;
  return 2 * R * Math.atan2(Math.sqrt(h), Math.sqrt(1 - h));
}

// 기준 주소(학교·회사 등)로부터 매물까지의 예상 이동 거리와 시간 계산
export function calcDistanceFromReference(
  room: Room,
  referenceAddress: string,
): DistanceEstimate {
  const ref = referenceAddress.trim();
  // 기준 주소가 비어 있으면 매물에 직접 입력된 기본 도보 시간(room.time) 사용
  if (!ref) {
    return {
      distanceKm: Number((((Number(room.time) || 10) * 4.2) / 60).toFixed(1)),
      minutes: Number(room.time) || 0,
      mode: '도보',
      fromReference: false,
    };
  }
  const refGeo = resolveAddressGeo(ref);
  const roomGeo = resolveAddressGeo(room.address || room.name || '');
  const straightKm = haversineKm(refGeo, roomGeo);
  // 실제 골목·도로 우회 계수(1.24배)를 반영한 예상 이동 거리
  const roadKm = Math.max(0.15, straightKm * 1.24);

  // 1.65km 이내는 도보(시속 4.2km), 그 이상은 대중교통 기준 시간으로 계산
  if (roadKm <= 1.65) {
    const walkMin = Math.max(2, Math.round((roadKm / 4.2) * 60));
    return {
      distanceKm: Number(roadKm.toFixed(1)),
      minutes: walkMin,
      mode: '도보',
      fromReference: true,
    };
  }
  const transitMin = Math.max(10, Math.round(7 + roadKm * 2.4));
  return {
    distanceKm: Number(roadKm.toFixed(1)),
    minutes: transitMin,
    mode: '이동',
    fromReference: true,
  };
}

// 점수 계산·정렬 시 기준 주소 여부에 따라 유효한 이동 시간(분) 반환
export function getEffectiveRoomTime(room: Room, referenceAddress: string): number {
  return calcDistanceFromReference(room, referenceAddress).minutes;
}

// 동작·관악 중심 간략 지도 SVG(800x480)의 실제 위경도 경계 범위
const SVG_BOUNDS = {
  minLat: 37.472,
  maxLat: 37.522,
  minLng: 126.915,
  maxLng: 126.993,
};

// 실제 위경도 좌표를 간략 지도 SVG(0~800, 0~480) 좌표로 투영
export function projectToSchematicMap(geo: GeoPoint): { x: number; y: number; clamped: boolean } {
  // 서쪽 화곡·까치산 권역은 왼쪽 전용 클러스터 영역에 깔끔하게 배치
  if (geo.zone === 'hwagok') {
    const dx = ((geo.lng - 126.8467) / 0.01) * 30;
    const dy = ((37.5356 - geo.lat) / 0.01) * 30;
    return {
      x: Math.max(42, Math.min(126, 78 + dx)),
      y: Math.max(82, Math.min(205, 145 + dy)),
      clamped: false,
    };
  }
  const rawX =
    ((geo.lng - SVG_BOUNDS.minLng) / (SVG_BOUNDS.maxLng - SVG_BOUNDS.minLng)) * 700 + 50;
  const rawY =
    ((SVG_BOUNDS.maxLat - geo.lat) / (SVG_BOUNDS.maxLat - SVG_BOUNDS.minLat)) * 390 + 45;
  const clamped = rawX < 34 || rawX > 766 || rawY < 32 || rawY > 448;
  return {
    x: Math.max(36, Math.min(764, rawX)),
    y: Math.max(34, Math.min(446, rawY)),
    clamped,
  };
}
