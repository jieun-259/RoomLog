/* 점수 계산 함수 모음 (홈 화면과 상세 화면에서 같이 사용)
   - isRoomEvaluated : 평가를 마친 매물인지
   - calcScoreParts  : 항목별 점수와 종합점수 계산
   - sortByTotal     : 추천순 정렬
   - getRoomRank     : 몇 위인지
   - createScoreTags : "가격 좋음", "면적 아쉬움" 태그 만들기
*/
function isRoomEvaluated(room) {
  // 별점을 하나라도 줬으면 평가 완료 (기준 함수는 common.js의 hasStarRating)
  return hasStarRating(room);
}

var SCORE_KEYS = ['price', 'dist', 'area', 'env'];
var SCORE_LABELS = { price: '가격', dist: '거리', area: '면적', env: '집 상태' };

function createScoreTags(item) {
  // 항목별 점수(0~100)를 보고 강점은 "좋음", 약점은 "아쉬움" 태그로 보여 준다.
  // 70점 이상: 좋음 / 30점 이하: 아쉬움 / 그 사이: 보통이라 표시하지 않음
  var wrap = document.createElement('div');
  wrap.className = 'card-tags';
  var good = [];
  var bad = [];
  SCORE_KEYS.forEach(function (key) {
    if (item[key] >= 70) {
      good.push(key);
    } else if (item[key] <= 30) {
      bad.push(key);
    }
  });
  good.forEach(function (key) {
    var tag = document.createElement('span');
    tag.className = 'card-tag is-good';
    tag.textContent = SCORE_LABELS[key] + ' 좋음';
    wrap.appendChild(tag);
  });
  bad.forEach(function (key) {
    var tag = document.createElement('span');
    tag.className = 'card-tag is-bad';
    tag.textContent = SCORE_LABELS[key] + ' 아쉬움';
    wrap.appendChild(tag);
  });
  if (!good.length && !bad.length) {
    var tag = document.createElement('span');
    tag.className = 'card-tag';
    tag.textContent = '전체적으로 무난함';
    wrap.appendChild(tag);
  }
  return wrap;
}

function loadHomeWeights() {
  // localStorage의 "weights"를 읽는다. 없으면 기본값(가격 8, 거리 6, 면적 3, 집 상태 3).
  var weights = { price: 8, dist: 6, area: 3, env: 3 };
  try {
    var parsed = JSON.parse(localStorage.getItem('weights'));
    if (parsed && typeof parsed === 'object') {
      weights = Object.assign(weights, parsed);
    }
  } catch (e) {
    // 기본 가중치 사용
  }
  return weights;
}

function calcScoreParts(room, rooms) {
  // 항목별 점수(0~100)와 가중치를 곱한 기여 점수를 함께 돌려준다.
  // 가격, 거리: 평가 완료 매물 중 가장 좋은 집 100점, 가장 나쁜 집 0점
  // 면적: 가장 넓은 집 100점, 가장 좁은 집 0점 / 집 상태: 별점 평균 ÷ 5 × 100
  var weights = loadHomeWeights();
  var sumW = (Number(weights.price) || 0) + (Number(weights.dist) || 0) + (Number(weights.area) || 0) + (Number(weights.env) || 0);
  if (sumW <= 0) {
    sumW = 1;
  }

  var list = (Array.isArray(rooms) ? rooms : []).filter(isRoomEvaluated);
  if (!list.length) {
    list = [room];
  }
  function cost(r) { return monthlyCost(r); } // 전세는 한 달 비용으로 바꿔서 비교
  function range(values, myValue, lowerIsBetter) {
    var min = Math.min.apply(null, values);
    var max = Math.max.apply(null, values);
    if (max === min) {
      return 100;
    }
    var ratio = (myValue - min) / (max - min);
    return lowerIsBetter ? (1 - ratio) * 100 : ratio * 100;
  }

  var item = {
    price: range(list.map(cost), cost(room), true),
    dist: range(list.map(function (r) { return Number(r.time) || 0; }), Number(room.time) || 0, true),
    area: range(list.map(function (r) { return Number(r.area) || 0; }), Number(room.area) || 0, false),
    env: 0
  };
  if (room.stars) {
    var vals = Object.keys(room.stars).map(function (k) { return Number(room.stars[k]) || 0; }).filter(function (v) { return v > 0; });
    if (vals.length) {
      item.env = (vals.reduce(function (acc, cur) { return acc + cur; }, 0) / vals.length) / 5 * 100;
    }
  }

  var contrib = {};
  var total = 0;
  ['price', 'dist', 'area', 'env'].forEach(function (key) {
    contrib[key] = item[key] * (Number(weights[key]) || 0) / sumW;
    total += contrib[key];
  });
  return { item: item, contrib: contrib, total: Math.round(total) };
}

function calcTotalScore(room, rooms) {
  // 가중치(weights)와 전체 매물 비교를 바탕으로 단일 매물(room)의 종합점수를 계산한다.
  if (!room || !isRoomEvaluated(room)) {
    return null;
  }
  return calcScoreParts(room, rooms).total;
}

function sortByTotal(rooms) {
  // calcTotalScore 결과를 기준으로 매물 배열(rooms)을 추천순 내림차순 정렬한다.
  if (!Array.isArray(rooms)) {
    return [];
  }
  return rooms.slice().sort(function (a, b) {
    var aDone = isRoomEvaluated(a);
    var bDone = isRoomEvaluated(b);
    if (aDone !== bDone) {
      return aDone ? -1 : 1;
    }
    var aScore = calcTotalScore(a, rooms) || 0;
    var bScore = calcTotalScore(b, rooms) || 0;
    return bScore - aScore;
  });
}

function getRoomRank(room, rooms) {
  // 평가 완료 매물 중 room이 몇 위인지 돌려준다. 평가 전이면 0.
  if (!isRoomEvaluated(room)) {
    return 0;
  }
  var done = sortByTotal(rooms).filter(isRoomEvaluated);
  for (var i = 0; i < done.length; i++) {
    if (String(done[i].id) === String(room.id)) {
      return i + 1;
    }
  }
  return 0;
}
