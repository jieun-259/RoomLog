/**
 * 매물 점수 산출 및 정렬/순위 계산 유틸리티
 * - 거래 중인 매물 풀을 기준으로 가격·거리·면적을 상대 비교(0~100점)하고,
 *   현장 별점과 가중치를 곱해 최종 종합점수와 순위를 계산합니다.
 */
import { SCORE_LABELS, WEIGHT_KEYS } from '../data/defaults';
import type { HomeSort, Room, ScoreParts, WeightKey, Weights } from '../types/room';
import { getEffectiveRoomTime } from './geo';
import { calcActiveStarAverage, hasStarRating, loadRawWeights, monthlyCost } from './storage';

// 현장 별점이 하나라도 입력되었으면 '평가 완료' 매물로 간주
export function isRoomEvaluated(room: Room | null | undefined): boolean {
  return hasStarRating(room);
}

export interface ScoreTag {
  type: 'good' | 'bad' | 'neutral';
  text: string;
}

// 매물 카드·상세 화면에 표시할 장단점 요약 태그 생성
export function getScoreTags(
  item: Weights,
  effectiveTime?: number,
  distanceGoodMin = 15,
): ScoreTag[] {
  const good: WeightKey[] = [];
  const bad: WeightKey[] = [];
  WEIGHT_KEYS.forEach((key) => {
    // 거리는 사용자 설정 기준 시간(예: 15분 이내)을 우선 반영해 좋음/아쉬움 판단
    if (key === 'dist' && typeof effectiveTime === 'number' && effectiveTime > 0) {
      if (effectiveTime <= distanceGoodMin) {
        good.push('dist');
      } else if (effectiveTime > distanceGoodMin * 1.6 && item.dist <= 35) {
        bad.push('dist');
      }
      return;
    }
    if (item[key] >= 70) good.push(key);
    else if (item[key] <= 30) bad.push(key);
  });
  const tags: ScoreTag[] = [];
  good.forEach((key) => tags.push({ type: 'good', text: `${SCORE_LABELS[key]} 좋음` }));
  bad.forEach((key) => tags.push({ type: 'bad', text: `${SCORE_LABELS[key]} 아쉬움` }));
  if (!tags.length) {
    tags.push({ type: 'neutral', text: '전체적으로 무난함' });
  }
  return tags;
}

// 4개 항목 점수(item)와 가중치 기여도(contrib), 평가 전 임시 조건 점수(pendingScore) 계산
function calcRawScoreParts(
  room: Room,
  rooms: Room[],
  customWeights?: Weights,
  referenceAddress = '',
): ScoreParts & { rawTotal: number; pendingScore: number } {
  const weights = customWeights || loadRawWeights();
  const wPrice = Math.max(0, Number(weights.price) || 0);
  const wDist = Math.max(0, Number(weights.dist) || 0);
  const wArea = Math.max(0, Number(weights.area) || 0);
  const wEnv = Math.max(0, Number(weights.env) || 0);
  const sumW = wPrice + wDist + wArea + wEnv || 1;

  // 거래완료 매물은 상대 평가 기준(최소/최대값)에서 제외해 활성 매물끼리 비교
  const source = Array.isArray(rooms) ? rooms : [];
  let list = source.filter((r) => !r.closed);
  if (!list.length) list = source.length ? source : [room];

  // 최소~최대 범위 내 상대 위치를 0~100점으로 정규화 (lowerIsBetter: 가격/거리는 낮을수록 100점)
  const range = (
    values: number[],
    myValue: number,
    lowerIsBetter: boolean,
    requirePositive = false,
  ): number => {
    const valid = requirePositive ? values.filter((v) => v > 0) : values;
    if (!valid.length || (requirePositive && myValue <= 0)) return 0;
    const min = Math.min(...valid);
    const max = Math.max(...valid);
    if (max === min) return 100;
    const ratio = (myValue - min) / (max - min);
    return lowerIsBetter ? (1 - ratio) * 100 : ratio * 100;
  };

  const item: Weights = {
    price: range(list.map(monthlyCost), monthlyCost(room), true, false),
    dist: range(
      list.map((r) => getEffectiveRoomTime(r, referenceAddress)),
      getEffectiveRoomTime(room, referenceAddress),
      true,
      true,
    ),
    area: range(
      list.map((r) => Number(r.area) || 0),
      Number(room.area) || 0,
      false,
      true,
    ),
    env: 0,
  };

  // 집 상태 점수는 입력된 별점들의 평균을 100점 만점으로 환산
  if (room.stars) {
    const vals = Object.values(room.stars)
      .map((v) => Number(v) || 0)
      .filter((v) => v > 0);
    if (vals.length) {
      item.env = (vals.reduce((acc, cur) => acc + cur, 0) / vals.length / 5) * 100;
    }
  }

  const normalizedWeights: Weights = {
    price: wPrice,
    dist: wDist,
    area: wArea,
    env: wEnv,
  };
  const contrib: Weights = { price: 0, dist: 0, area: 0, env: 0 };
  let rawTotal = 0;
  WEIGHT_KEYS.forEach((key) => {
    contrib[key] = (item[key] * normalizedWeights[key]) / sumW;
    rawTotal += contrib[key];
  });

  // 별점 입력 전('평가 전') 매물끼리도 객관 조건(가격·거리·면적) 순서를 매기기 위한 예비 점수
  const condSum = wPrice + wDist + wArea;
  const pendingScore =
    condSum > 0
      ? (item.price * wPrice + item.dist * wDist + item.area * wArea) / condSum
      : (item.price + item.dist + item.area) / 3;

  return { item, contrib, total: Math.round(rawTotal), rawTotal, pendingScore };
}

// 외부에서 항목별 점수 및 반올림 총점을 조회할 때 사용하는 함수
export function calcScoreParts(
  room: Room,
  rooms: Room[],
  customWeights?: Weights,
  referenceAddress = '',
): ScoreParts {
  const { item, contrib, total } = calcRawScoreParts(room, rooms, customWeights, referenceAddress);
  return { item, contrib, total };
}

// 평가 완료 매물이면 총점 반환, 평가 전이면 null 반환
export function calcTotalScore(
  room: Room,
  rooms: Room[],
  customWeights?: Weights,
  referenceAddress = '',
): number | null {
  if (!room || !isRoomEvaluated(room)) return null;
  return calcScoreParts(room, rooms, customWeights, referenceAddress).total;
}

// 동점일 때 매물 ID 순으로 안정 정렬하기 위한 비교 함수
function compareIdsAsc(a: Room, b: Room): number {
  const na = Number(a.id);
  const nb = Number(b.id);
  if (!Number.isNaN(na) && !Number.isNaN(nb) && na !== nb) {
    return na - nb;
  }
  return String(a.id).localeCompare(String(b.id));
}

// 선택한 정렬 기준(추천순/방문일순/가격순/거리순/면적순/최신순)에 맞춰 매물 목록 정렬
export function sortRoomsByMode(
  rooms: Room[],
  mode: HomeSort,
  activePool: Room[],
  weights: Weights,
  referenceAddress = '',
): Room[] {
  const scoreMeta = new Map<string | number, { rawTotal: number; pendingScore: number }>();
  if (mode === 'score') {
    rooms.forEach((r) => {
      const parts = calcRawScoreParts(r, activePool, weights, referenceAddress);
      scoreMeta.set(r.id, {
        rawTotal: parts.rawTotal,
        pendingScore: parts.pendingScore,
      });
    });
  }

  return [...rooms].sort((a, b) => {
    // 거래완료 매물은 항상 목록 아래쪽으로 배치
    if (Boolean(a.closed) !== Boolean(b.closed)) {
      return a.closed ? 1 : -1;
    }
    if (mode === 'score') {
      const aDone = !a.closed && isRoomEvaluated(a);
      const bDone = !b.closed && isRoomEvaluated(b);
      // 평가 완료 매물을 평가 전 매물보다 우선 정렬
      if (aDone !== bDone) return aDone ? -1 : 1;

      const metaA = scoreMeta.get(a.id);
      const metaB = scoreMeta.get(b.id);
      if (aDone && bDone) {
        const diff = (metaB?.rawTotal || 0) - (metaA?.rawTotal || 0);
        if (Math.abs(diff) > 1e-6) return diff;
        const starDiff = calcActiveStarAverage(b) - calcActiveStarAverage(a);
        if (Math.abs(starDiff) > 1e-6) return starDiff;
      } else {
        // 평가 전 매물끼리는 가격·거리·면적 예비 점수(pendingScore)로 순위 결정
        const pendingDiff = (metaB?.pendingScore || 0) - (metaA?.pendingScore || 0);
        if (Math.abs(pendingDiff) > 1e-6) return pendingDiff;
      }
      const costDiff = monthlyCost(a) - monthlyCost(b);
      if (Math.abs(costDiff) > 1e-6) return costDiff;
      return compareIdsAsc(a, b);
    }
    if (mode === 'visit') {
      const aHas = Boolean(a.visitDate);
      const bHas = Boolean(b.visitDate);
      if (aHas !== bHas) return aHas ? -1 : 1;
      if (aHas && bHas) {
        const aKey = `${a.visitDate}${a.visitTime || '99:99'}`;
        const bKey = `${b.visitDate}${b.visitTime || '99:99'}`;
        const cmp = aKey.localeCompare(bKey);
        if (cmp !== 0) return cmp;
      }
      return compareIdsAsc(a, b);
    }
    if (mode === 'price') {
      const costDiff = monthlyCost(a) - monthlyCost(b);
      if (Math.abs(costDiff) > 1e-6) return costDiff;
      const depDiff = (Number(a.deposit) || 0) - (Number(b.deposit) || 0);
      if (depDiff !== 0) return depDiff;
      return compareIdsAsc(a, b);
    }
    if (mode === 'dist') {
      const tA = getEffectiveRoomTime(a, referenceAddress);
      const tB = getEffectiveRoomTime(b, referenceAddress);
      const normA = tA > 0 ? tA : 99999;
      const normB = tB > 0 ? tB : 99999;
      if (normA !== normB) return normA - normB;
      const costDiff = monthlyCost(a) - monthlyCost(b);
      if (Math.abs(costDiff) > 1e-6) return costDiff;
      return compareIdsAsc(a, b);
    }
    if (mode === 'area') {
      const areaDiff = (Number(b.area) || 0) - (Number(a.area) || 0);
      if (areaDiff !== 0) return areaDiff;
      const costDiff = monthlyCost(a) - monthlyCost(b);
      if (Math.abs(costDiff) > 1e-6) return costDiff;
      return compareIdsAsc(a, b);
    }
    return compareIdsAsc(b, a);
  });
}

// 현재 정렬 모드 기준으로 각 매물의 순위(1위, 2위, ...) 매핑 생성
export function computeSortRankMap(
  activeRooms: Room[],
  mode: HomeSort,
  weights: Weights,
  referenceAddress = '',
): Map<string | number, number> {
  const sorted = sortRoomsByMode(activeRooms, mode, activeRooms, weights, referenceAddress);
  const rankMap = new Map<string | number, number>();
  let rank = 1;
  for (const r of sorted) {
    if (r.closed) continue;
    if (mode === 'visit' && !r.visitDate) continue;
    if (mode === 'dist' && getEffectiveRoomTime(r, referenceAddress) <= 0) continue;
    if (mode === 'area' && (Number(r.area) || 0) <= 0) continue;
    rankMap.set(r.id, rank);
    rank += 1;
  }
  return rankMap;
}

// 기본 추천순('score')으로 정렬된 매물 배열 반환
export function sortByTotal(
  rooms: Room[],
  customWeights?: Weights,
  referenceAddress = '',
): Room[] {
  if (!Array.isArray(rooms)) return [];
  const weights = customWeights || loadRawWeights();
  const activePool = rooms.filter((r) => !r.closed);
  return sortRoomsByMode(
    rooms,
    'score',
    activePool.length ? activePool : rooms,
    weights,
    referenceAddress,
  );
}

// 특정 매물 1곳의 추천순 순위 번호 조회 (거래완료 매물은 0)
export function getRoomRank(
  room: Room,
  rooms: Room[],
  customWeights?: Weights,
  referenceAddress = '',
): number {
  if (!room || room.closed) return 0;
  const weights = customWeights || loadRawWeights();
  const activeRooms = (Array.isArray(rooms) ? rooms : []).filter((r) => !r.closed);
  const rankMap = computeSortRankMap(activeRooms, 'score', weights, referenceAddress);
  return rankMap.get(room.id) || 0;
}
