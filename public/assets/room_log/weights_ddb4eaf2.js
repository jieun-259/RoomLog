var WEIGHT_KEYS = ['price', 'dist', 'area', 'env'];
var DEFAULT_WEIGHTS = { price: 40, dist: 30, area: 15, env: 15 };

// 네 항목의 합이 항상 100이 되도록 비율(%)로 관리한다.
var weightState = Object.assign({}, DEFAULT_WEIGHTS);

// 자주 쓰는 가중치 조합 (가격, 거리, 면적, 집 상태 순서, 합 100)
var WEIGHT_PRESETS = [
  { name: '기본', desc: '가격과 거리를 먼저', w: { price: 40, dist: 30, area: 15, env: 15 } },
  { name: '가격이 중요해요', desc: '싼 방이 위로', w: { price: 60, dist: 20, area: 10, env: 10 } },
  { name: '거리가 중요해요', desc: '가까운 방이 위로', w: { price: 20, dist: 55, area: 10, env: 15 } },
  { name: '넓은 방이 좋아요', desc: '넓은 방이 위로', w: { price: 20, dist: 20, area: 45, env: 15 } },
  { name: '집 상태가 중요해요', desc: '별점 높은 방이 위로', w: { price: 20, dist: 20, area: 15, env: 45 } },
  { name: '모두 똑같이', desc: '네 항목 25%씩', w: { price: 25, dist: 25, area: 25, env: 25 } }
];

// 지금 고른 추천 조합 번호 (초기화하면 이 조합의 값으로 돌아간다). 저장 버튼을 누를 때 같이 저장.
var selectedPreset = 0;

function loadSelectedPreset() {
  try {
    var n = Number(localStorage.getItem('weightPreset'));
    if (n >= 0 && n < WEIGHT_PRESETS.length) {
      return n;
    }
  } catch (e) {
    // 읽기 실패 시 기본
  }
  return 0;
}

function renderPresets() {
  // '지금 비율' 옆에 고른 조합 이름. 슬라이더로 비율을 바꿨으면 '(직접 조정)'을 붙인다.
  var preset = WEIGHT_PRESETS[selectedPreset];
  var same = WEIGHT_KEYS.every(function (k) { return weightState[k] === preset.w[k]; });
  var nameEl = document.getElementById('weight-preset-name');
  if (nameEl) {
    nameEl.innerHTML = '<span class="preset-chip">' + preset.name + '</span>' + (same ? '' : '<span class="preset-edited">직접 조정</span>');
  }
  // 조합 팝업이 열려 있으면 고른 조합에 표시
  document.querySelectorAll('.weight-preset').forEach(function (btn, i) {
    var on = i === selectedPreset;
    btn.classList.toggle('is-selected', on);
    btn.setAttribute('aria-pressed', on ? 'true' : 'false');
  });
}

function openPresetPicker() {
  // '추천 조합' 버튼: 조합 목록을 레이어 팝업으로 띄운다.
  closePresetPicker();
  var dim = document.createElement('div');
  dim.className = 'room-picker-dim';
  dim.id = 'preset-picker';
  var html = '<div class="room-picker preset-picker" role="dialog" aria-modal="true" aria-label="어떤 게 중요한가요?">' +
    '<div class="room-picker-head"><strong>어떤 게 중요한가요?</strong>' +
    '<button type="button" class="room-picker-close" aria-label="닫기" onclick="closePresetPicker()">×</button></div>' +
    '<div class="weight-preset-grid">';
  WEIGHT_PRESETS.forEach(function (preset, i) {
    html += '<button type="button" class="weight-preset" onclick="applyPreset(' + i + '); closePresetPicker();">' +
      '<strong>' + preset.name + (i === selectedPreset ? ' <b class="preset-now">현재</b>' : '') + '</strong><span>' + preset.desc + '</span>' +
      '<em>가격 ' + preset.w.price + ' · 거리 ' + preset.w.dist + ' · 면적 ' + preset.w.area + ' · 집 상태 ' + preset.w.env + '</em></button>';
  });
  html += '</div><p class="preset-picker-note">고른 뒤 아래 슬라이더로 더 다듬을 수 있어요. 저장을 눌러야 홈에 반영돼요.</p></div>';
  dim.innerHTML = html;
  dim.onclick = function (e) {
    if (e.target === dim) {
      closePresetPicker();
    }
  };
  document.body.appendChild(dim);
  renderPresets();
}

function closePresetPicker() {
  var el = document.getElementById('preset-picker');
  if (el) {
    el.remove();
  }
}

document.addEventListener('keydown', function (e) {
  if (e.key === 'Escape') {
    closePresetPicker();
  }
});

function applyPreset(index) {
  // 조합을 누르면 슬라이더 네 개를 그 비율로 바꾼다. (저장 버튼을 눌러야 저장)
  selectedPreset = index;
  weightState = Object.assign({}, WEIGHT_PRESETS[index].w);
  updateWeightPercents();
}

function toPercentWeights(raw) {
  // 저장된 값(예전 0~10 방식 포함)을 합이 100인 비율로 바꾼다.
  var sum = WEIGHT_KEYS.reduce(function (acc, key) {
    return acc + Math.max(0, Number(raw[key]) || 0);
  }, 0);
  if (sum <= 0) {
    return Object.assign({}, DEFAULT_WEIGHTS);
  }
  var result = {};
  WEIGHT_KEYS.forEach(function (key) {
    result[key] = Math.max(0, Number(raw[key]) || 0) / sum * 100;
  });
  return roundTo100(result);
}

function roundTo100(values) {
  // 소수점 비율을 5% 단위 정수로 반올림하되, 합이 정확히 100이 되게 맞춘다.
  var step = 5;
  var rounded = {};
  var total = 0;
  WEIGHT_KEYS.forEach(function (key) {
    rounded[key] = Math.round(values[key] / step) * step;
    total += rounded[key];
  });
  var diff = 100 - total;
  // 남거나 모자란 만큼을 가장 큰 항목(또는 줄일 수 있는 항목)에서 조정
  var order = WEIGHT_KEYS.slice().sort(function (a, b) { return values[b] - values[a]; });
  var i = 0;
  while (diff !== 0 && i < 40) {
    var key = order[i % order.length];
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

function loadWeights() {
  // localStorage의 "weights" 키에서 저장된 가중치를 불러와 합이 100인 비율로 돌려준다.
  try {
    var parsed = JSON.parse(localStorage.getItem('weights'));
    if (parsed && typeof parsed === 'object') {
      return toPercentWeights(Object.assign({}, DEFAULT_WEIGHTS, parsed));
    }
  } catch (e) {
    // 읽기 오류 시 기본값
  }
  return Object.assign({}, DEFAULT_WEIGHTS);
}

function updateWeightPercents() {
  // 4개 슬라이더의 위치, 채움 길이, 퍼센트 글자, 위쪽 비율 막대를 모두 현재 값으로 맞춘다.
  renderPresets();
  renderScoreExample();
  WEIGHT_KEYS.forEach(function (key) {
    var value = Number(weightState[key]) || 0;
    var slider = document.getElementById('weight-' + key);
    if (!slider) {
      return;
    }
    if (Number(slider.value) !== value) {
      slider.value = value;
    }
    slider.style.setProperty('--fill', value + '%');
    slider.setAttribute('aria-valuetext', value + '%');

    var card = slider.closest('.weight-card');
    var percentEl = card ? card.querySelector('.weight-percent') : null;
    if (percentEl) {
      percentEl.textContent = value + '%';
    }
    var seg = document.querySelector('#weight-overview-bar .seg-' + key);
    if (seg) {
      seg.style.width = value + '%';
      var label = SCORE_LABELS[key];
      seg.textContent = value >= 8 ? value + '%' : ''; // 항목 이름은 아래 범례에 있으니 막대에는 숫자만
      seg.title = label + ' ' + value + '%';
    }
    var legend = document.querySelector('.weight-legend [data-key="' + key + '"] b');
    if (legend) {
      legend.textContent = value + '%';
    }
  });
}

function setWeight(key, value) {
  // 한 항목을 바꾸면, 바뀐 만큼을 나머지 세 항목이 지금 비율대로 나눠서 늘리거나 줄인다.
  if (WEIGHT_KEYS.indexOf(key) === -1) {
    return;
  }
  var newValue = Math.min(100, Math.max(0, Number(value) || 0));
  var others = WEIGHT_KEYS.filter(function (k) { return k !== key; });
  var rest = 100 - newValue;
  var othersSum = others.reduce(function (acc, k) { return acc + (Number(weightState[k]) || 0); }, 0);

  var next = {};
  next[key] = newValue;
  others.forEach(function (k) {
    next[k] = othersSum > 0
      ? (Number(weightState[k]) || 0) / othersSum * rest
      : rest / others.length;
  });

  // 반올림으로 합이 어긋나지 않게 맞추되, 사용자가 움직인 항목 값은 그대로 둔다.
  var rounded = {};
  var total = newValue;
  others.forEach(function (k) {
    rounded[k] = Math.round(next[k] / 5) * 5;
    total += rounded[k];
  });
  var diff = 100 - total;
  var order = others.slice().sort(function (a, b) { return next[b] - next[a]; });
  var guard = 0;
  while (diff !== 0 && guard < 40) {
    var target = order[guard % order.length];
    if (diff > 0) {
      rounded[target] += 5;
      diff -= 5;
    } else if (rounded[target] >= 5) {
      rounded[target] -= 5;
      diff += 5;
    }
    guard += 1;
  }
  rounded[key] = newValue;
  weightState = rounded;
  updateWeightPercents();
}

function saveWeights() {
  // 현재 설정된 4개 가중치(합 100)를 localStorage의 "weights" 키에 저장한다.
  try {
    localStorage.setItem('weights', JSON.stringify(weightState));
    localStorage.setItem('weightPreset', String(selectedPreset));
  } catch (e) {
    // 저장 공간 제한 시 무시
  }
}

function resetWeights() {
  // '초기화' 버튼: 확인 팝업을 띄운 뒤, 고른 추천 조합의 처음 비율로 되돌리고 바로 저장한다.
  var preset = WEIGHT_PRESETS[selectedPreset];
  showConfirm('비율을 초기화할까요?',
    '선택한 조합의 초기값으로 초기화합니다. 현재 추천 조합 : (' + preset.name + ')',
    function () {
      weightState = Object.assign({}, preset.w);
      updateWeightPercents();
      saveWeights();
      showToast(preset.name + ' 조합으로 되돌렸어요.'); // 잠깐 보였다가 사라지는 알림
    });
}

document.addEventListener('DOMContentLoaded', function () {
  selectedPreset = loadSelectedPreset();
  weightState = loadWeights();
  updateWeightPercents();
});


/* ---------- 실제 매물로 점수 계산 예시 ----------
   평가를 마친 매물(거래완료 제외) 하나를 골라
   항목 점수 × 지금 비율 = 얻은 점수 를 표로 보여준다. */
function exampleRooms() {
  // 점수를 매길 수 있는 매물만 (평가 완료, 거래완료 아님)
  return loadRooms().filter(function (r) { return isRoomEvaluated(r) && !r.closed; });
}

function fillExampleSelect() {
  // 매물 고르기 목록을 채운다. 처음에는 지금 비율로 1위인 매물을 고른다.
  var select = document.getElementById('score-example-select');
  var box = document.getElementById('score-example');
  var rooms = exampleRooms();
  if (!select || !box || !rooms.length) {
    var none = document.getElementById('score-help-empty');
    if (none) {
      none.hidden = false; // 평가한 매물이 없으면 안내 문구만
    }
    return;
  }
  box.hidden = false;
  var best = rooms[0];
  var bestTotal = -1;
  rooms.forEach(function (r) {
    var parts = calcScoreParts(r, rooms).item;
    var total = WEIGHT_KEYS.reduce(function (acc, k) { return acc + parts[k] * weightState[k] / 100; }, 0);
    if (total > bestTotal) {
      bestTotal = total;
      best = r;
    }
  });
  select.innerHTML = '';
  rooms.forEach(function (r) {
    var opt = document.createElement('option');
    opt.value = r.id;
    opt.textContent = r.name || '이름 없는 매물';
    select.appendChild(opt);
  });
  select.value = best.id;
}

function renderScoreExample() {
  // 고른 매물의 항목 점수와 지금 비율로 얻은 점수를 표에 적는다.
  var select = document.getElementById('score-example-select');
  var body = document.getElementById('score-example-body');
  if (!select || !body || !select.value) {
    return;
  }
  var rooms = exampleRooms();
  var room = rooms.filter(function (r) { return String(r.id) === select.value; })[0];
  if (!room) {
    return;
  }
  var item = calcScoreParts(room, rooms).item;
  var cost = (Number(room.rent) || 0) + (Number(room.fee) || 0);
  // 항목 이름 아래 한 줄: 실제 값 + 본 집들 사이에서 어느 쪽인지
  function where(score, best, worst) {
    if (score >= 99.5) {
      return '본 집 중 가장 ' + best;
    }
    if (score <= 0.5) {
      return '본 집 중 가장 ' + worst;
    }
    return score >= 50 ? '평균보다 ' + best : '평균보다 ' + worst;
  }
  var raw = {
    price: '월 ' + cost + '만원 · ' + where(item.price, '쌈', '비쌈'),
    dist: (Number(room.time) || 0) + '분 · ' + where(item.dist, '가까움', '멂'),
    area: (Number(room.area) || 0) + '㎡ · ' + where(item.area, '넓음', '좁음'),
    env: '별점 ' + (item.env / 20).toFixed(1) + ' ÷ 5'
  };
  var total = 0;
  body.innerHTML = '';
  WEIGHT_KEYS.forEach(function (k) {
    var got = item[k] * weightState[k] / 100;
    total += got;
    var tr = document.createElement('tr');
    tr.innerHTML = '<th>' + SCORE_LABELS[k] + '<span>' + raw[k] + '</span></th>' +
      '<td>' + Math.round(item[k]) + '점</td>' +
      '<td>× ' + weightState[k] + '%</td>' +
      '<td><strong>' + got.toFixed(1) + '점</strong></td>';
    body.appendChild(tr);
  });
  document.getElementById('score-example-total').textContent = Math.round(total) + '점';
}

document.addEventListener('DOMContentLoaded', function () {
  fillExampleSelect();
  renderScoreExample();
});
