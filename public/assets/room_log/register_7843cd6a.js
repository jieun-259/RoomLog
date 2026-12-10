var registerState = {
  editId: null,
  feeItems: [],
  photos: [],
  // 버튼으로 고르는 항목 (방향, 반려동물, 주차). 처음 값은 '미확인'
  choices: { dealType: '월세', direction: '미확인', pet: '미확인', parking: '미확인' }
};

function pickChoice(field, value) {
  // 방향, 반려동물, 주차 버튼 중 하나를 고른다.
  registerState.choices[field] = value;
  syncChoiceButtons();
}

function syncDealType() {
  // 전세면 월세 칸을 숨기고 '보증금'을 '전세금'으로 바꾼다.
  var jeonse = registerState.choices.dealType === '전세';
  var rentField = document.getElementById('rent-field');
  var label = document.getElementById('deposit-label');
  var deposit = document.getElementById('room-deposit');
  if (rentField) {
    rentField.hidden = jeonse;
  }
  if (label) {
    label.textContent = jeonse ? '전세금' : '보증금';
  }
  if (deposit) {
    deposit.placeholder = jeonse ? '15000' : '1000';
  }
}

function syncChoiceButtons() {
  // 지금 고른 값의 버튼에만 선택 표시를 붙인다.
  syncDealType();
  document.querySelectorAll('.choice-btn').forEach(function (btn) {
    var field = btn.getAttribute('data-field');
    var selected = registerState.choices[field] === btn.getAttribute('data-value');
    btn.classList.toggle('is-selected', selected);
    btn.setAttribute('aria-pressed', selected ? 'true' : 'false');
  });
}

function formatPhone(value) {
  // 숫자만 남기고 전화번호 모양으로 하이픈(-)을 넣는다.
  // 010-1234-5678 / 02-123-4567 / 02-1234-5678 / 031-123-4567 / 1588-1234
  var n = String(value).replace(/[^0-9]/g, '').slice(0, 11);
  if (n.indexOf('02') === 0) {
    // 서울 지역번호 02
    if (n.length <= 2) return n;
    if (n.length <= 5) return n.slice(0, 2) + '-' + n.slice(2);
    if (n.length <= 9) return n.slice(0, 2) + '-' + n.slice(2, n.length - 4) + '-' + n.slice(n.length - 4);
    return n.slice(0, 2) + '-' + n.slice(2, 6) + '-' + n.slice(6, 10);
  }
  if (n.length === 8 && n.charAt(0) === '1') {
    // 1588-1234 같은 대표번호
    return n.slice(0, 4) + '-' + n.slice(4);
  }
  if (n.length <= 3) return n;
  if (n.length <= 6) return n.slice(0, 3) + '-' + n.slice(3);
  if (n.length <= 10) return n.slice(0, 3) + '-' + n.slice(3, n.length - 4) + '-' + n.slice(n.length - 4);
  return n.slice(0, 3) + '-' + n.slice(3, 7) + '-' + n.slice(7);
}

function toggleMoveNow() {
  // '즉시 입주'를 체크하면 입주 가능일 날짜 칸을 잠근다.
  var now = document.getElementById('room-move-now');
  var dateEl = document.getElementById('room-move-in');
  if (now && dateEl) {
    dateEl.disabled = now.checked;
    if (now.checked) {
      dateEl.value = '';
    }
  }
}

var MAX_PHOTOS = 5;

function showFormError(message) {
  // 입력 오류 안내도 잠깐 떴다가 사라지는 알림으로 보여 준다.
  showToast(message);
}

function syncFeeButtons() {
  var buttons = document.querySelectorAll('.fee-chip-btn');
  buttons.forEach(function (btn) {
    var label = btn.getAttribute('data-fee') || btn.textContent.trim();
    var selected = registerState.feeItems.indexOf(label) !== -1;
    btn.classList.toggle('is-selected', selected);
    btn.setAttribute('aria-pressed', selected ? 'true' : 'false');
  });
}

function renderPhotoGallery(focusIndex) {
  // 올린 사진을 옆으로 넘겨 보는 슬라이더로 그린다. 첫 번째 사진이 대표 사진(홈 목록 썸네일)이다.
  var gallery = document.getElementById('photo-gallery');
  var countEl = document.getElementById('photo-count');
  var helpEl = document.getElementById('photo-help');
  var photos = registerState.photos;
  if (countEl) {
    countEl.textContent = photos.length + ' / ' + MAX_PHOTOS + '장';
  }
  if (helpEl) {
    helpEl.hidden = photos.length < 2;
    helpEl.textContent = '사진 양옆의 ‹ › 버튼(PC는 사진에 마우스를 올리면 보여요)을 누르거나, 아래 작은 사진을 꾹 누른 채 끌어서 순서를 바꿀 수 있어요. 첫 번째 사진이 대표 사진이에요.';
  }
  if (!gallery) {
    return;
  }
  gallery.innerHTML = '';
  if (!photos.length) {
    return;
  }

  var track = document.createElement('div');
  track.className = 'photo-track';

  photos.forEach(function (dataUrl, index) {
    var slide = document.createElement('div');
    slide.className = 'photo-slide' + (index === 0 ? ' is-thumb' : '');

    var img = document.createElement('img');
    img.src = dataUrl;
    img.alt = (index + 1) + '번째 사진' + (index === 0 ? ' (대표)' : '');
    slide.appendChild(img);

    if (index === 0) {
      var badge = document.createElement('span');
      badge.className = 'photo-thumb-badge';
      badge.textContent = '대표';
      slide.appendChild(badge);
    }

    var remove = document.createElement('button');
    remove.type = 'button';
    remove.className = 'photo-remove';
    remove.setAttribute('aria-label', (index + 1) + '번째 사진 삭제');
    remove.innerHTML = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>';
    remove.addEventListener('click', function () { removePhoto(index); });
    slide.appendChild(remove);

    if (photos.length > 1) {
      // 큰 사진 아래 '앞으로 / 뒤로' 버튼 (아래 작은 사진 꾹 눌러 끌기와 함께 사용)
      var moves = document.createElement('div');
      moves.className = 'photo-move';
      moves.innerHTML =
        '<button type="button" aria-label="' + (index + 1) + '번째 사진 앞으로" ' + (index === 0 ? 'disabled' : '') + '><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="15 18 9 12 15 6"/></svg></button>' +
        '<span>순서</span>' +
        '<button type="button" aria-label="' + (index + 1) + '번째 사진 뒤로" ' + (index === photos.length - 1 ? 'disabled' : '') + '><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="9 18 15 12 9 6"/></svg></button>';
      moves.children[0].addEventListener('click', function () { movePhoto(index, -1); });
      moves.children[2].addEventListener('click', function () { movePhoto(index, 1); });
      slide.appendChild(moves);
    }

    var pos = document.createElement('span');
    pos.className = 'photo-pos';
    pos.textContent = (index + 1) + ' / ' + photos.length;
    slide.appendChild(pos);

    track.appendChild(slide);
  });
  gallery.appendChild(track);

  // 아래 썸네일 줄: 누르면 그 사진으로 이동, 꾹 누르고 끌면 순서 바꾸기
  var strip = document.createElement('div');
  strip.className = 'photo-strip';
  photos.forEach(function (dataUrl, i) {
    var thumb = document.createElement('img');
    thumb.src = dataUrl;
    thumb.alt = '';
    thumb.className = 'photo-strip-item';
    thumb.setAttribute('data-index', i);
    thumb.draggable = false;
    thumb.addEventListener('pointerdown', function () { startPress(i); }); // 꾹 눌러 끌어서 옮기기
    thumb.addEventListener('click', function () { showSlide(i); });
    thumb.addEventListener('contextmenu', function (e) { e.preventDefault(); });
    strip.appendChild(thumb);
  });
  gallery.appendChild(strip);

  // 순서를 바꾼 사진이 화면에 보이도록 스크롤
  if (typeof focusIndex === 'number' && track.children[focusIndex]) {
    track.scrollLeft = track.children[focusIndex].offsetLeft - track.offsetLeft;
  }
}

/* ---------- 썸네일 꾹 눌러서 순서 바꾸기 ----------
   1. startPress : 썸네일을 누르면 0.4초 기다렸다가 "잡기" 시작
   2. dragOver   : 잡은 채로 움직이면 손가락 아래 썸네일을 놓을 자리로 표시
   3. dropPhoto  : 손을 떼면 그 자리로 사진을 옮김
*/
var pressTimer = null; // 0.4초 기다리는 타이머
var dragFrom = -1;     // 잡은 사진 번호 (-1이면 안 잡은 상태)
var dragTo = -1;       // 놓을 자리 번호

function startPress(index) {
  // 0.4초 동안 누르고 있으면 그 사진을 잡는다.
  clearTimeout(pressTimer);
  pressTimer = setTimeout(function () {
    dragFrom = index;
    dragTo = index;
    markThumbs();
    if (navigator.vibrate) {
      navigator.vibrate(30); // 휴대폰이면 짧게 진동
    }
  }, 400);
}

function dragOver(x, y) {
  // 잡은 상태에서 손가락(마우스) 아래에 있는 썸네일을 놓을 자리로 정한다.
  if (dragFrom < 0) {
    return;
  }
  var el = document.elementFromPoint(x, y);
  if (el && el.classList.contains('photo-strip-item')) {
    dragTo = Number(el.getAttribute('data-index'));
    markThumbs();
  }
}

function dropPhoto() {
  // 손을 떼면 잡은 사진을 놓을 자리로 옮긴다. 맨 앞으로 오면 대표 사진이 된다.
  clearTimeout(pressTimer);
  if (dragFrom < 0) {
    return;
  }
  var from = dragFrom;
  var to = dragTo;
  dragFrom = -1;
  dragTo = -1;
  if (from !== to) {
    var moved = registerState.photos.splice(from, 1)[0];
    registerState.photos.splice(to, 0, moved);
  }
  renderPhotoGallery(to);
}

function markThumbs() {
  // 잡은 썸네일과 놓을 자리 썸네일에 표시를 붙인다.
  document.querySelectorAll('.photo-strip-item').forEach(function (thumb, i) {
    thumb.classList.toggle('is-picked', i === dragFrom);
    thumb.classList.toggle('is-target', i === dragTo && i !== dragFrom);
  });
}

function showSlide(index) {
  // 위쪽 큰 슬라이더를 index번째 사진으로 넘긴다.
  var track = document.querySelector('.photo-track');
  if (track && track.children[index]) {
    track.scrollTo({ left: track.children[index].offsetLeft - track.offsetLeft, behavior: 'smooth' });
  }
}

document.addEventListener('pointermove', function (e) { dragOver(e.clientX, e.clientY); });
document.addEventListener('pointerup', dropPhoto);
document.addEventListener('pointercancel', dropPhoto);

function movePhoto(index, step) {
  // ‹ › 버튼: 사진을 한 칸 앞(-1) 또는 뒤(+1)로 옮긴다.
  var to = index + step;
  var photos = registerState.photos;
  if (to < 0 || to >= photos.length) {
    return;
  }
  var moved = photos.splice(index, 1)[0];
  photos.splice(to, 0, moved);
  renderPhotoGallery(to);
}

function removePhoto(index) {
  // index번째 사진을 지운다.
  registerState.photos.splice(index, 1);
  renderPhotoGallery();
}

function resizePhoto(file, callback) {
  // 사진 1장을 긴 변 720px 이하 JPEG로 줄여 저장용 문자열(data URL)로 돌려준다.
  var reader = new FileReader();
  reader.onload = function (event) {
    var result = event.target && event.target.result ? String(event.target.result) : '';
    if (!result) {
      callback('');
      return;
    }
    var img = new Image();
    img.onload = function () {
      var maxSide = 720;
      var width = img.width;
      var height = img.height;
      if (width > maxSide || height > maxSide) {
        if (width >= height) {
          height = Math.round((height * maxSide) / width);
          width = maxSide;
        } else {
          width = Math.round((width * maxSide) / height);
          height = maxSide;
        }
      }
      var canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      var ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.drawImage(img, 0, 0, width, height);
        callback(canvas.toDataURL('image/jpeg', 0.7));
      } else {
        callback(result);
      }
    };
    img.onerror = function () { callback(''); };
    img.src = result;
  };
  reader.readAsDataURL(file);
}

function openForm() {
  // 주소의 ?id= 유무를 확인해 등록 모드 또는 수정 모드로 폼을 초기화한다.
  var params = new URLSearchParams(window.location.search);
  var idParam = params.get('id');
  var titleEl = document.querySelector('.header-title');
  var deleteBtn = document.getElementById('delete-room-btn');
  var submitBtn = document.getElementById('submit-room-btn');

  showFormError('');

  if (idParam && findRoom(idParam)) {
    registerState.editId = idParam;
    if (titleEl) {
      titleEl.textContent = '매물 수정';
    }
    document.title = '매물 수정 · 자취방 선택 도우미';
    // 수정 화면에서 뒤로 가면 상세 화면으로 돌아간다.
    var backBtn = document.querySelector('.back-btn');
    if (backBtn) {
      backBtn.href = 'detail.html?id=' + encodeURIComponent(idParam);
    }
    if (deleteBtn) {
      deleteBtn.style.display = 'inline-flex';
      deleteBtn.onclick = function () {
        deleteRoom(registerState.editId);
      };
    }
    var goCard = document.getElementById('edit-continue-card');
    if (goCard) {
      goCard.hidden = false; // 수정 화면에서만 '이어서 평가하기' 보이기
    }
    if (submitBtn) {
      submitBtn.textContent = '수정';
      submitBtn.onclick = function () {
        updateRoom(registerState.editId, getFormData());
      };
    }
    fillForm(idParam);
  } else {
    registerState.editId = null;
    registerState.feeItems = [];
    registerState.photos = [];
    renderPhotoGallery();

    if (titleEl) {
      titleEl.textContent = '매물 등록';
    }
    document.title = '매물 등록 · 자취방 선택 도우미';

    var inputIds = [
      'room-name',
      'room-address',
      'room-visit-date',
      'room-visit-time',
      'room-deposit',
      'room-rent',
      'room-fee',
      'room-area',
      'room-floor',
      'room-time',
      'room-total-floor',
      'room-rooms',
      'room-baths',
      'room-age',
      'room-move-in',
      'room-agent',
      'room-phone',
      'room-safety',
      'room-feature',
      'room-etc'
    ];
    inputIds.forEach(function (id) {
      var el = document.getElementById(id);
      if (el) {
        el.value = '';
      }
    });

    syncFeeButtons();
    document.getElementById('room-move-nego').checked = false;
    document.getElementById('room-move-now').checked = false;
    toggleMoveNow();
    registerState.choices = { dealType: '월세', direction: '미확인', pet: '미확인', parking: '미확인' };
    syncChoiceButtons();

    if (deleteBtn) {
      deleteBtn.style.display = 'none';
    }
    if (submitBtn) {
      submitBtn.textContent = '등록';
      submitBtn.onclick = function () {
        addRoom(getFormData());
      };
    }
  }
}

function previewPhotos(files) {
  // 선택한 사진 여러 장을 줄여서 목록에 추가한다. 최대 5장까지만 받는다.
  var list = Array.prototype.slice.call(files || []);
  var room = MAX_PHOTOS - registerState.photos.length;
  if (!list.length) {
    return;
  }
  if (room <= 0) {
    showFormError('사진은 최대 ' + MAX_PHOTOS + '장까지 올릴 수 있어요.');
    return;
  }
  if (list.length > room) {
    showFormError('사진은 최대 ' + MAX_PHOTOS + '장까지라서 ' + room + '장만 추가했어요.');
    list = list.slice(0, room);
  } else {
    showFormError('');
  }
  var results = new Array(list.length);
  var done = 0;
  list.forEach(function (file, i) {
    resizePhoto(file, function (dataUrl) {
      results[i] = dataUrl;
      done += 1;
      if (done === list.length) {
        results.forEach(function (url) {
          if (url) {
            registerState.photos.push(url);
          }
        });
        renderPhotoGallery();
      }
    });
  });
}

function previewPhoto(file) {
  // (이전 코드 호환용) 사진 1장을 추가한다.
  previewPhotos(file ? [file] : []);
}

function getFormData() {
  // 입력 폼의 매물 정보와 숫자 항목, feeItems를 읽어 객체로 반환한다.
  function readText(id) {
    var el = document.getElementById(id);
    return el ? el.value.trim() : '';
  }

  function readNum(id) {
    var el = document.getElementById(id);
    if (!el || el.value === '') {
      return 0;
    }
    var parsed = Number(el.value);
    return isNaN(parsed) ? 0 : parsed;
  }

  return {
    name: readText('room-name'),
    address: readText('room-address'),
    visitDate: readText('room-visit-date'),
    visitTime: readText('room-visit-time'),
    deposit: readNum('room-deposit'),
    rent: registerState.choices.dealType === '전세' ? 0 : readNum('room-rent'),
    fee: readNum('room-fee'),
    area: readNum('room-area'),
    floor: readNum('room-floor'),
    totalFloor: readNum('room-total-floor'),
    rooms: readNum('room-rooms'),
    baths: readNum('room-baths'),
    age: readNum('room-age'),
    time: readNum('room-time'),
    dealType: registerState.choices.dealType,
    direction: registerState.choices.direction,
    pet: registerState.choices.pet,
    parking: registerState.choices.parking,
    moveIn: readText('room-move-in'),
    moveNego: document.getElementById('room-move-nego').checked,
    moveNow: document.getElementById('room-move-now').checked,
    agent: readText('room-agent'),
    phone: formatPhone(readText('room-phone')),
    safety: readText('room-safety'),
    feature: readText('room-feature'),
    feeItems: registerState.feeItems.slice(),
    etc: readText('room-etc'),
    photos: registerState.photos.slice(),
    photo: registerState.photos[0] || ''
  };
}

function fillForm(id) {
  // 수정 모드일 때 id에 해당하는 기존 매물 데이터와 feeItems를 폼에 채운다.
  var room = findRoom(id);
  if (!room) {
    return;
  }

  function setValue(elId, val) {
    var el = document.getElementById(elId);
    if (el) {
      el.value = val !== undefined && val !== null ? String(val) : '';
    }
  }

  setValue('room-name', room.name || '');
  setValue('room-address', room.address || '');
  setValue('room-visit-date', room.visitDate || '');
  setValue('room-visit-time', room.visitTime || '');
  setValue('room-deposit', room.deposit !== undefined ? room.deposit : '');
  setValue('room-rent', room.rent !== undefined ? room.rent : '');
  setValue('room-fee', room.fee !== undefined ? room.fee : '');
  setValue('room-area', room.area !== undefined ? room.area : '');
  setValue('room-floor', room.floor !== undefined ? room.floor : '');
  setValue('room-time', room.time !== undefined ? room.time : '');
  setValue('room-total-floor', room.totalFloor || '');
  setValue('room-rooms', room.rooms || '');
  setValue('room-baths', room.baths || '');
  setValue('room-age', room.age || '');
  setValue('room-move-in', room.moveIn || '');
  setValue('room-agent', room.agent || '');
  setValue('room-phone', room.phone || '');
  setValue('room-safety', room.safety || '');
  setValue('room-feature', room.feature || '');
  setValue('room-etc', room.etc || '');
  document.getElementById('room-move-nego').checked = Boolean(room.moveNego);
  document.getElementById('room-move-now').checked = Boolean(room.moveNow);
  toggleMoveNow();
  registerState.choices = {
    direction: room.direction || '미확인',
    pet: room.pet || '미확인',
    dealType: room.dealType === '전세' ? '전세' : '월세',
    parking: room.parking || '미확인'
  };
  syncChoiceButtons();

  registerState.feeItems = Array.isArray(room.feeItems) ? room.feeItems.slice() : [];
  syncFeeButtons();
  registerState.photos = Array.isArray(room.photos) ? room.photos.slice() : (room.photo ? [room.photo] : []);
  renderPhotoGallery();
}

function toggleFeeItem(item) {
  // 관리비 포함 항목 버튼 클릭 시 선택 상태를 전환하고 feeItems 배열을 갱신한다.
  if (!item) {
    return;
  }
  var idx = registerState.feeItems.indexOf(item);
  if (idx === -1) {
    registerState.feeItems.push(item);
  } else {
    registerState.feeItems.splice(idx, 1);
  }
  syncFeeButtons();
}

/* ---------- 필수 입력 확인 ----------
   매물 이름 + 추천 점수 계산에 꼭 필요한 값(보증금, 월세, 전용면적, 이동 시간)은 비우면 저장하지 않는다. */
var REQUIRED_FIELDS = [
  { id: 'room-name', label: '매물 이름' },
  { id: 'room-deposit', label: '보증금(전세금)' },
  { id: 'room-rent', label: '월세' },
  { id: 'room-area', label: '전용면적' },
  { id: 'room-time', label: '이동 시간' }
];

function checkRequired() {
  // 빈 필수 칸에 빨간 테두리를 붙이고, 첫 번째 빈 칸으로 이동한다. 모두 채웠으면 true.
  var missing = [];
  REQUIRED_FIELDS.forEach(function (f) {
    if (f.id === 'room-rent' && registerState.choices.dealType === '전세') {
      return; // 전세는 월세가 없음
    }
    var el = document.getElementById(f.id);
    var empty = !el || String(el.value).trim() === '';
    if (el) {
      el.classList.toggle('is-invalid', empty);
    }
    if (empty) {
      missing.push(f);
    }
  });
  if (missing.length) {
    showFormError('필수 항목을 입력해 주세요: ' + missing.map(function (f) { return f.label; }).join(', '));
    var first = document.getElementById(missing[0].id);
    if (first) {
      first.scrollIntoView({ behavior: 'smooth', block: 'center' });
      first.focus({ preventScroll: true });
    }
    return false;
  }
  return true;
}

function addRoom(room) {
  // 새 매물 객체를 생성해 localStorage의 rooms 목록에 추가 저장한다.
  if (!checkRequired()) {
    return;
  }
  if (!room || !room.name) {
    showFormError('매물 이름을 입력해 주세요.');
    var nameInput = document.getElementById('room-name');
    if (nameInput) {
      nameInput.classList.add('is-invalid'); // 빨간 테두리로 어디를 채워야 하는지 표시
      nameInput.focus();
    }
    return;
  }

  var rooms = loadRooms();
  var newRoom = Object.assign({}, room, {
    id: Date.now(),
    feeItems: Array.isArray(room.feeItems) ? room.feeItems.slice() : [],
    evaluated: false,
    totalScore: null
  });

  rooms.push(newRoom);
  if (!saveRooms(rooms)) {
    showFormError('저장 공간이 부족해 매물을 저장하지 못했어요. 사진 크기를 줄여서 다시 시도해 주세요.');
    return;
  }
  window.location.href = 'detail.html?id=' + encodeURIComponent(newRoom.id);
}

function updateRoom(id, room, nextUrl) {
  // 기존 매물 id를 찾아 수정된 매물 정보로 갱신한 뒤 저장한다.
  if (!checkRequired()) {
    return;
  }
  var targetId = id !== undefined && id !== null ? id : registerState.editId;
  if (!room || !room.name) {
    showFormError('매물 이름을 입력해 주세요.');
    var nameInput = document.getElementById('room-name');
    if (nameInput) {
      nameInput.classList.add('is-invalid'); // 빨간 테두리로 어디를 채워야 하는지 표시
      nameInput.focus();
    }
    return;
  }

  var rooms = loadRooms();
  var updated = false;
  for (var i = 0; i < rooms.length; i++) {
    if (String(rooms[i].id) === String(targetId)) {
      rooms[i] = Object.assign({}, rooms[i], room, {
        id: rooms[i].id,
        feeItems: Array.isArray(room.feeItems) ? room.feeItems.slice() : []
      });
      updated = true;
      break;
    }
  }

  if (!updated) {
    showFormError('수정할 매물을 찾지 못했어요.');
    return;
  }

  if (!saveRooms(rooms)) {
    showFormError('저장 공간이 부족해 수정 내용을 저장하지 못했어요.');
    return;
  }
  // nextUrl이 있으면 저장 뒤 그 화면(체크리스트, 메모)으로, 없으면 상세로
  window.location.href = nextUrl || 'detail.html?id=' + encodeURIComponent(targetId);
}

function continueEditTo(page) {
  // 수정 화면 → 체크리스트 / 별점과 메모로 이어가기. 저장할지 먼저 물어본다.
  var name = page === 'checklist' ? '현장 체크리스트' : '별점·메모';
  var url = page + '.html?id=' + encodeURIComponent(registerState.editId);
  showConfirm('저장하고 넘어가시겠습니까?', '수정한 내용을 저장하고 ' + name + ' 화면으로 이동해요.', function () {
    updateRoom(registerState.editId, getFormData(), url);
  });
}

function deleteRoom(id) {
  // 해당 id의 매물을 목록에서 삭제하고 저장한 뒤 홈으로 이동한다.
  var targetId = id !== undefined && id !== null ? id : registerState.editId;
  var rooms = loadRooms().filter(function (room) {
    return String(room.id) !== String(targetId);
  });
  saveRooms(rooms);
  window.location.href = './';
}

document.addEventListener('DOMContentLoaded', function () {
  openForm();
});
