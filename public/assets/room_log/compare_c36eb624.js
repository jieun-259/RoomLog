/* 전체 매물 비교 화면 (compare.html)
   모든 매물을 표 하나로 보여 주고, 항목 이름을 누르면 정렬한다.
   항목마다 가장 좋은 값은 초록색으로 표시한다. */

// 지금 정렬 기준과 방향 (처음에는 종합점수 높은 순)
var cmpSortKey = 'score';
var cmpSortDir = 'desc';

// 표의 열: key, 이름, 값 구하기, 보여 줄 글, 좋은 방향('high' 높을수록, 'low' 낮을수록)
function getCompareColumns(rooms) {
  return [
    {
      key: 'score', label: '종합점수', better: 'high',
      val: function (r) { return isRoomEvaluated(r) && !r.closed ? calcScoreParts(r, rooms).total : null; },
      show: function (v, r) { return r.closed ? '거래완료' : (v === null ? '평가 전' : v + '점'); }
    },
    {
      key: 'price', label: '보증금 / 월세', better: 'low',
      val: function (r) { return monthlyCost(r); },
      show: function (v, r) { return isJeonse(r) ? '전세 ' + formatManwon(r.deposit) : formatManwon(r.deposit) + ' / ' + (Number(r.rent) || 0); }
    },
    {
      key: 'monthly', label: '한 달 비용', better: 'low',
      val: function (r) { return Math.round(monthlyCost(r)); },
      show: function (v) { return '약 ' + v + '만원'; }
    },
    {
      key: 'area', label: '면적', better: 'high',
      val: function (r) { return Number(r.area) || null; },
      show: function (v) { return v ? v + '㎡' : '-'; }
    },
    {
      key: 'time', label: '거리', better: 'low',
      val: function (r) { return Number(r.time) || null; },
      show: function (v) { return v ? '도보 ' + v + '분' : '-'; }
    },
    {
      key: 'floor', label: '층', better: '',
      val: function (r) { return Number(r.floor) || null; },
      show: function (v) { return v ? v + '층' : '-'; }
    },
    {
      key: 'star', label: '별점', better: 'high',
      val: function (r) { var v = compareStarAvg(r); return v || null; },
      show: function (v) { return v ? '★ ' + v.toFixed(1) : '-'; }
    }
  ];
}

function sortCompareBy(key) {
  // 같은 항목을 다시 누르면 방향을 바꾼다. 새 항목은 좋은 쪽이 위로 오게 시작.
  if (cmpSortKey === key) {
    cmpSortDir = cmpSortDir === 'desc' ? 'asc' : 'desc';
  } else {
    cmpSortKey = key;
    cmpSortDir = (key === 'price' || key === 'monthly' || key === 'time') ? 'asc' : 'desc';
  }
  renderCompareTable();
}

function renderCompareTable() {
  var allRooms = loadRooms();
  var withClosed = document.getElementById('cmp-closed').checked;
  var rooms = allRooms.filter(function (r) { return withClosed || !r.closed; });
  // 점수와 순위는 홈, 상세와 똑같이 거래완료를 뺀 매물끼리 계산한다.
  var activeRooms = allRooms.filter(function (r) { return !r.closed; });
  var columns = getCompareColumns(activeRooms);
  var table = document.getElementById('cmp-table');
  document.getElementById('cmp-empty').hidden = rooms.length > 0;
  if (!rooms.length) {
    table.innerHTML = '';
    return;
  }

  // 각 매물의 값을 미리 구해 둔다.
  var rows = rooms.map(function (r) {
    var values = {};
    columns.forEach(function (c) { values[c.key] = c.val(r); });
    return { room: r, values: values };
  });

  // 정렬: 값이 없는 매물(평가 전 등)은 항상 아래로
  rows.sort(function (a, b) {
    var x = a.values[cmpSortKey];
    var y = b.values[cmpSortKey];
    if (x === null && y === null) { return 0; }
    if (x === null) { return 1; }
    if (y === null) { return -1; }
    return cmpSortDir === 'asc' ? x - y : y - x;
  });

  // 항목마다 가장 좋은 값 찾기 (거래완료 매물은 제외)
  var best = {};
  columns.forEach(function (c) {
    if (!c.better) { return; }
    var vals = rows.filter(function (row) { return !row.room.closed && row.values[c.key] !== null; })
      .map(function (row) { return row.values[c.key]; });
    if (vals.length < 2) { return; }
    best[c.key] = c.better === 'high' ? Math.max.apply(null, vals) : Math.min.apply(null, vals);
  });

  var dark = document.documentElement.classList.contains('dark');
  var arrow = cmpSortDir === 'asc' ? ' ↑' : ' ↓';
  var html = '<thead><tr><th class="cmp-name-col" scope="col">매물</th>' + columns.map(function (c) {
    var on = c.key === cmpSortKey;
    return '<th scope="col"' + (on ? ' aria-sort="' + (cmpSortDir === 'asc' ? 'ascending' : 'descending') + '"' : '') + '>' +
      '<button type="button" class="cmp-sort' + (on ? ' is-on' : '') + '" onclick="sortCompareBy(\'' + c.key + '\')">' + c.label + (on ? arrow : '') + '</button></th>';
  }).join('') + '</tr></thead><tbody>';

  rows.forEach(function (row) {
    var r = row.room;
    var photo = (r.photos && r.photos[0]) || r.photo;
    var thumb = photo ? '<img src="' + photo + '" alt="">' : '<img src="img/icon-mark' + (dark ? '-dark' : '') + '.svg" alt="" class="cmp-noimg">';
    var rank = r.closed ? 0 : getRoomRank(r, activeRooms);
    html += '<tr class="' + (r.closed ? 'is-closed' : '') + '" onclick="location.href=\'detail.html?id=' + r.id + '\'">' +
      '<th class="cmp-name-col" scope="row"><a href="detail.html?id=' + r.id + '" class="cmp-room">' +
      '<span class="cmp-thumb">' + thumb + '</span>' +
      '<span class="cmp-room-text"><strong>' + escapePickerText(r.name) + '</strong>' +
      (rank ? '<span class="cmp-rank">' + rank + '위</span>' : '') + '</span></a></th>' +
      columns.map(function (c) {
        var v = row.values[c.key];
        var isBest = !r.closed && best[c.key] !== undefined && v === best[c.key];
        return '<td class="' + (isBest ? 'is-best' : '') + (c.key === 'score' ? ' cmp-score' : '') + '">' + c.show(v, r) + '</td>';
      }).join('') + '</tr>';
  });
  table.innerHTML = html + '</tbody>';

  // ----- 모바일, 태블릿용: 정렬 칩 + 매물 카드 -----
  document.getElementById('cmp-sort-chips').innerHTML = columns.map(function (c) {
    var on = c.key === cmpSortKey;
    return '<button type="button" class="cmp-chip' + (on ? ' is-on' : '') + '" aria-pressed="' + on + '" onclick="sortCompareBy(\'' + c.key + '\')">' +
      c.label + (on ? arrow : '') + '</button>';
  }).join('');

  // 고른 항목 하나를 막대그래프로: 모든 매물을 그 항목 기준으로 나란히 비교한다.
  // 막대는 더 좋을수록 길다. (낮을수록 좋은 항목은 가장 낮은 값 / 내 값)
  var col = columns.filter(function (c) { return c.key === cmpSortKey; })[0];
  var nums = rows.map(function (row) { return row.values[col.key]; }).filter(function (v) { return v !== null; });
  var maxV = nums.length ? Math.max.apply(null, nums) : 1;
  var minV = nums.length ? Math.min.apply(null, nums) : 0;
  var place = 0;
  document.getElementById('cmp-cards').innerHTML =
    '<p class="cmp-bars-title"><span class="cmp-bars-name"><strong>' + col.label + '</strong> 기준으로 비교</span>' +
    (col.better ? '<span>' + (col.better === 'low' ? '낮을수록 좋아요' : '높을수록 좋아요') + '</span>' : '') + '</p>' +
    rows.map(function (row) {
      var r = row.room;
      var v = row.values[col.key];
      var pct = 0;
      if (v !== null && v > 0) {
        pct = col.better === 'low' ? Math.round(minV / v * 100) : Math.round(v / (maxV || 1) * 100);
      }
      // 순위: 정렬 방향과 상관없이 '더 좋은 값'이 몇 개인지로 매긴다. (같은 값은 같은 순위)
      if (v !== null && col.better) {
        place = 1 + nums.filter(function (o) { return col.better === 'low' ? o < v : o > v; }).length;
      }
      var isBest = !r.closed && best[col.key] !== undefined && v === best[col.key];
      var photo = (r.photos && r.photos[0]) || r.photo;
      var thumb = photo ? '<img src="' + photo + '" alt="">' : '<img src="img/icon-mark' + (dark ? '-dark' : '') + '.svg" alt="" class="cmp-noimg">';
      return '<a class="cmp-bar-row' + (isBest ? ' is-best' : '') + (r.closed ? ' is-closed' : '') + '" href="detail.html?id=' + r.id + '">' +
        // 순위를 매길 수 없으면(값 없음, 좋고 나쁨이 없는 항목) '-'로 자리를 채워 줄을 맞춘다.
        '<span class="cmp-bar-place">' + (v !== null && col.better ? place : '-') + '</span>' +
        '<span class="cmp-thumb">' + thumb + '</span>' +
        '<span class="cmp-bar-main"><span class="cmp-bar-top"><strong>' + escapePickerText(r.name) + '</strong><b>' + col.show(v, r) + '</b></span>' +
        '<span class="cmp-bar-track"><i style="width:' + pct + '%"></i></span></span></a>';
    }).join('');
}

document.addEventListener('DOMContentLoaded', renderCompareTable);
