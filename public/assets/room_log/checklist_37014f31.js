
var checklistState = {
  roomId: null,
  openGroups: { '방문 전': true } // 펼쳐 둔 묶음. 처음에는 '방문 전'만 펼침
};

function toggleCheckGroup(title) {
  // 묶음 제목을 누르면 접고 펼친다. (체크해도 화면을 다시 그릴 때 상태 유지)
  checklistState.openGroups[title] = !checklistState.openGroups[title];
  var group = document.querySelector('.check-group[data-group="' + title + '"]');
  if (group) {
    var open = checklistState.openGroups[title];
    group.classList.toggle('is-open', open);
    group.querySelector('.check-group-title').setAttribute('aria-expanded', open ? 'true' : 'false');
  }
}

function getChecklistUrlId() {
  // 주소의 ?id= 값을 읽는다. 없으면 null.
  var params = new URLSearchParams(window.location.search);
  return params.get('id');
}

function escapeChecklistText(text) {
  // 사용자가 입력한 글자를 화면에 안전하게 넣기 위해 특수문자를 바꾼다.
  return String(text)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function renderChecklist(id) {
  // 매물 id의 체크리스트 항목 상태를 불러와 기본 6개와 사용자 추가 항목에 표시한다.
  var rooms = loadRooms();
  var room = id ? findRoom(id) : null;
  if (!room) {
    room = rooms[0] || null;
  }
  checklistState.roomId = room ? room.id : null;

  // 상단 매물 정보
  var titleEl = document.querySelector('.room-context-title');
  var subEl = document.querySelector('.room-context-sub');
  if (titleEl) {
    titleEl.textContent = room ? room.name : '등록된 매물이 없어요';
  }
  if (subEl) {
    subEl.textContent = room
      ? formatPrice(room) + (room.visitDate ? ' · 방문일 ' + room.visitDate : '')
      : '';
  }

  // 매물 선택 select: ?id= 가 없을 때만 보여 준다.
  var selectEl = document.getElementById('checklist-room-select');
  if (selectEl) {
    selectEl.innerHTML = rooms.map(function (r) {
      var selected = room && String(r.id) === String(room.id) ? ' selected' : '';
      return '<option value="' + r.id + '"' + selected + '>' + escapeChecklistText(r.name) + '</option>';
    }).join('');
    var field = selectEl.closest('.form-field');
    if (field) {
      field.hidden = Boolean(getChecklistUrlId());
    }
  }

  // 항목 목록
  var listEl = document.querySelector('.checklist-list');
  if (!listEl) {
    return;
  }
  var checked = (room && room.checklist) || {};
  var customItems = loadCheckItems();

  function checkRow(item, customIndex) {
    // 체크 항목 한 줄. customIndex가 있으면 직접 추가한 항목이라 삭제 버튼을 붙인다.
    var safe = escapeChecklistText(item);
    var isCustom = customIndex !== undefined;
    return '<div class="check-row' + (isCustom ? ' is-custom' : '') + '">' +
      '<label class="check-label">' +
        '<input type="checkbox" data-item="' + safe + '"' + (checked[item] ? ' checked' : '') + (room ? '' : ' disabled') + '>' +
        '<span>' + safe + '</span>' +
      '</label>' +
      (isCustom ? '<button type="button" class="check-delete-btn" data-index="' + customIndex + '" aria-label="' + safe + ' 항목 삭제">×</button>' : '') +
    '</div>';
  }

  function groupHtml(title, rowsHtml, doneCount, total) {
    // 묶음 제목(체크한 수 / 전체 수)과 그 안의 항목들
    var open = Boolean(checklistState.openGroups[title]);
    return '<div class="check-group' + (open ? ' is-open' : '') + '" data-group="' + title + '">' +
      '<button type="button" class="check-group-title" aria-expanded="' + open + '" onclick="toggleCheckGroup(\'' + title + '\')">' +
      title + ' <span>' + doneCount + ' / ' + total + '</span>' +
      '<svg class="check-group-arrow" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="6 9 12 15 18 9"></polyline></svg>' +
      '</button>' +
      '<div class="check-group-body">' + rowsHtml + '</div></div>';
  }

  function countChecked(items) {
    return items.filter(function (item) { return checked[item]; }).length;
  }

  var html = CHECK_GROUPS.map(function (group) {
    return groupHtml(group.title, group.items.map(function (item) { return checkRow(item); }).join(''),
      countChecked(group.items), group.items.length);
  }).join('');
  if (customItems.length) {
    html += groupHtml('기타', customItems.map(function (item, i) { return checkRow(item, i); }).join(''),
      countChecked(customItems), customItems.length);
  }
  listEl.innerHTML = html;

  listEl.querySelectorAll('input[type="checkbox"]').forEach(function (box) {
    box.addEventListener('change', function () {
      toggleCheck(checklistState.roomId, box.getAttribute('data-item'));
      // 묶음 제목의 '체크한 수 / 전체 수'를 바로 고친다
      var group = box.closest('.check-group');
      if (group) {
        var all = group.querySelectorAll('input[type="checkbox"]');
        var done = group.querySelectorAll('input[type="checkbox"]:checked');
        group.querySelector('.check-group-title span').textContent = done.length + ' / ' + all.length;
      }
    });
  });
  listEl.querySelectorAll('.check-delete-btn').forEach(function (btn) {
    btn.addEventListener('click', function () {
      removeCheckItem(Number(btn.getAttribute('data-index')));
    });
  });
}

function toggleCheck(id, item) {
  // 특정 항목의 체크 여부를 전환하고 변경된 체크리스트를 저장한다.
  if (id === null || id === undefined) {
    return;
  }
  var rooms = loadRooms();
  for (var i = 0; i < rooms.length; i++) {
    if (String(rooms[i].id) === String(id)) {
      var checklist = rooms[i].checklist || {};
      checklist[item] = !checklist[item];
      rooms[i].checklist = checklist;
      break;
    }
  }
  saveRooms(rooms);
}

function loadCheckItems() {
  // localStorage의 "checkItems" 키에서 사용자 추가 체크리스트 항목 배열을 불러온다.
  try {
    var parsed = JSON.parse(localStorage.getItem('checkItems'));
    return Array.isArray(parsed) ? parsed : [];
  } catch (e) {
    return [];
  }
}

function saveCheckItems(items) {
  // 사용자 추가 항목 배열을 localStorage의 "checkItems" 키에 저장한다.
  try {
    localStorage.setItem('checkItems', JSON.stringify(items));
  } catch (e) {
    // 저장 공간 제한 시 무시
  }
}

function addCheckItem() {
  // 입력칸의 새 체크리스트 항목을 "checkItems"에 추가 저장하고 화면을 갱신한다.
  var input = document.getElementById('new-check-item');
  if (!input) {
    return;
  }
  var text = input.value.trim();
  if (!text) {
    input.focus();
    return;
  }
  var items = loadCheckItems();
  if (DEFAULT_CHECK_ITEMS.indexOf(text) !== -1 || items.indexOf(text) !== -1) {
    input.value = '';
    return;
  }
  items.push(text);
  saveCheckItems(items);
  input.value = '';
  renderChecklist(checklistState.roomId);
}

function removeCheckItem(index) {
  // 직접 추가한 체크리스트 항목을 인덱스(index) 기준으로 삭제한다.
  var items = loadCheckItems();
  var removed = items[index];
  if (removed === undefined) {
    return;
  }
  items.splice(index, 1);
  saveCheckItems(items);

  // 모든 매물의 체크 기록에서도 지운다.
  var rooms = loadRooms();
  rooms.forEach(function (room) {
    if (room.checklist && Object.prototype.hasOwnProperty.call(room.checklist, removed)) {
      delete room.checklist[removed];
    }
  });
  saveRooms(rooms);
  renderChecklist(checklistState.roomId);
}

document.addEventListener('DOMContentLoaded', function () {
  linkBackToDetail();
  var input = document.getElementById('new-check-item');
  if (input) {
    input.addEventListener('keydown', function (event) {
      if (event.key === 'Enter') {
        event.preventDefault();
        addCheckItem();
      }
    });
  }
  renderChecklist(getChecklistUrlId());
});


function continueChecklistToMemo() {
  // '별점·메모 이어서 하기': 체크는 누를 때마다 이미 저장되므로, 같은 매물의 별점·메모 화면으로 바로 넘어간다.
  var id = new URLSearchParams(window.location.search).get('id');
  var selectEl = document.getElementById('checklist-room-select');
  if (!id && selectEl) {
    id = selectEl.value;
  }
  if (!id) {
    return;
  }
  // 체크한 항목은 누를 때마다 저장되지만, 넘어가기 전에 한 번 더 확인한다.
  showConfirm('저장하고 넘어가시겠습니까?', '체크한 항목을 저장하고 별점·메모 화면으로 이동해요.', function () {
    window.location.href = 'memo.html?id=' + encodeURIComponent(id);
  });
}
