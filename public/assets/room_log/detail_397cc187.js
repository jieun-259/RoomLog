/* 매물 상세 화면 (detail.html?id=1)
   - renderDetail     : 화면 전체를 채운다 (아래 함수들을 차례로 부름)
   - renderPhotos     : 사진 슬라이더
   - renderInfo       : 보증금, 월세 같은 기본 정보
   - renderChecks     : 체크리스트 결과
   - renderStars      : 별점과 메모
*/

var DETAIL_STAR_ITEMS = ['채광', '방음', '수압', '청결'];

function getDetailId() {
  // 주소의 ?id= 값을 읽는다.
  return new URLSearchParams(window.location.search).get('id');
}

function setText(id, text) {
  // id로 찾은 요소의 글자를 바꾼다.
  var el = document.getElementById(id);
  if (el) {
    el.textContent = text;
  }
}

function renderPhotos(room) {
  // 사진을 옆으로 넘겨 보는 슬라이더로 그린다. 사진이 없으면 집 그림을 보여 준다.
  var box = document.getElementById('detail-photos');
  var photos = Array.isArray(room.photos) && room.photos.length ? room.photos : (room.photo ? [room.photo] : []);
  box.innerHTML = '';
  if (!photos.length) {
    box.innerHTML = '<div class="detail-no-photo"><img src="img/icon-mark.svg" alt=""><span>등록된 사진이 없어요</span></div>';
    return;
  }
  var track = document.createElement('div');
  track.className = 'photo-track';
  photos.forEach(function (src, i) {
    var slide = document.createElement('div');
    slide.className = 'photo-slide';
    var img = document.createElement('img');
    img.src = src;
    img.alt = (i + 1) + '번째 사진';
    slide.appendChild(img);
    slide.classList.add('is-zoomable');
    slide.addEventListener('click', function () { openPhotoViewer(photos, i); });
    var pos = document.createElement('span');
    pos.className = 'photo-pos';
    pos.textContent = (i + 1) + ' / ' + photos.length;
    slide.appendChild(pos);
    track.appendChild(slide);
  });
  box.appendChild(track);
}

/* ---------- 사진 크게 보기 ----------
   상세 사진을 누르면 화면 전체에 어두운 배경과 함께 큰 사진을 보여 준다.
   ‹ › 버튼, 키보드 ← →, 옆으로 밀기로 넘기고, × 나 esc로 닫는다. */
var viewerIndex = 0;

function openPhotoViewer(photos, startIndex) {
  // 매물 고르기 팝업과 같은 모양의 레이어 팝업으로 사진을 크게 보여준다.
  closePhotoViewer();
  viewerIndex = startIndex;
  var title = document.getElementById('detail-name');
  var dim = document.createElement('div');
  dim.className = 'room-picker-dim photo-viewer';
  dim.innerHTML = '<div class="room-picker pv-box" role="dialog" aria-modal="true" aria-label="사진 크게 보기">' +
    '<div class="room-picker-head"><strong>' + escapePickerText(title ? title.textContent : '사진') +
    ' <span class="pv-count"></span></strong>' +
    '<button type="button" class="room-picker-close pv-close" aria-label="닫기">×</button></div>' +
    '<div class="pv-stage"><div class="pv-track"></div>' +
    (photos.length > 1
      ? '<button type="button" class="pv-nav pv-prev" aria-label="이전 사진"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="15 18 9 12 15 6"/></svg></button>' +
        '<button type="button" class="pv-nav pv-next" aria-label="다음 사진"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="9 18 15 12 9 6"/></svg></button>'
      : '') +
    '</div>' +
    (photos.length > 1 ? '<div class="pv-thumbs"></div>' : '') +
    '</div>';
  var track = dim.querySelector('.pv-track');
  var thumbs = dim.querySelector('.pv-thumbs');
  photos.forEach(function (src, i) {
    var slide = document.createElement('div');
    slide.className = 'pv-slide';
    slide.innerHTML = '<img src="' + src + '" alt="' + (i + 1) + '번째 사진">';
    track.appendChild(slide);
    if (thumbs) {
      var t = document.createElement('button');
      t.type = 'button';
      t.className = 'pv-thumb';
      t.setAttribute('aria-label', (i + 1) + '번째 사진 보기');
      t.innerHTML = '<img src="' + src + '" alt="">';
      t.onclick = function () { movePhotoViewer(i - viewerIndex); };
      thumbs.appendChild(t);
    }
  });
  dim.onclick = function (e) {
    if (e.target === dim) {
      closePhotoViewer(); // 바깥 어두운 곳을 누르면 닫기
    }
  };
  document.body.appendChild(dim);
  document.documentElement.classList.add('viewer-open');

  dim.querySelector('.pv-close').onclick = closePhotoViewer;
  if (photos.length > 1) {
    dim.querySelector('.pv-prev').onclick = function () { movePhotoViewer(-1); };
    dim.querySelector('.pv-next').onclick = function () { movePhotoViewer(1); };
  }
  // 옆으로 밀어서 넘겼을 때 몇 번째 사진인지 맞추기
  track.addEventListener('scroll', function () {
    viewerIndex = Math.round(track.scrollLeft / track.clientWidth);
    updatePhotoViewerCount(photos.length);
  });
  track.scrollLeft = track.clientWidth * startIndex;
  updatePhotoViewerCount(photos.length);
  document.addEventListener('keydown', photoViewerKeys);
}

function movePhotoViewer(step) {
  // ‹ › 버튼: 앞뒤 사진으로 넘긴다. 모바일 밀어 넘기기처럼 처음/마지막에서 멈춘다.
  var track = document.querySelector('.pv-track');
  if (!track) {
    return;
  }
  var count = track.children.length;
  viewerIndex = Math.max(0, Math.min(count - 1, viewerIndex + step));
  track.scrollTo({ left: track.clientWidth * viewerIndex, behavior: 'smooth' });
  updatePhotoViewerCount(count);
}

function updatePhotoViewerCount(count) {
  var el = document.querySelector('.pv-count');
  if (el) {
    el.textContent = (viewerIndex + 1) + ' / ' + count;
  }
  // 아래 작은 사진 중 지금 보는 사진에 테두리 표시
  document.querySelectorAll('.pv-thumb').forEach(function (t, i) {
    t.classList.toggle('is-current', i === viewerIndex);
  });
  // 처음 사진이면 ‹, 마지막 사진이면 › 버튼 숨김
  var prev = document.querySelector('.pv-prev');
  var next = document.querySelector('.pv-next');
  if (prev) {
    prev.hidden = viewerIndex === 0;
  }
  if (next) {
    next.hidden = viewerIndex === count - 1;
  }
}

function photoViewerKeys(e) {
  if (e.key === 'Escape') {
    closePhotoViewer();
  } else if (e.key === 'ArrowLeft') {
    movePhotoViewer(-1);
  } else if (e.key === 'ArrowRight') {
    movePhotoViewer(1);
  }
}

function closePhotoViewer() {
  var box = document.querySelector('.photo-viewer');
  if (box) {
    box.remove();
  }
  document.documentElement.classList.remove('viewer-open');
  document.removeEventListener('keydown', photoViewerKeys);
}

function renderInfo(room) {
  // 기본 정보를 "이름: 값" 줄로 보여 준다. 값이 없는 줄은 빼고 보여 준다.
  var fee = Number(room.fee) || 0;
  var feeText = fee ? fee + '만원' : '없음';
  if (Array.isArray(room.feeItems) && room.feeItems.length) {
    feeText += ' (' + room.feeItems.join(', ') + ' 포함)';
  }
  // 층수: "3층 / 전체 5층"
  var floorText = room.floor ? room.floor + '층' : '';
  if (room.totalFloor) {
    floorText += (floorText ? ' / ' : '') + '전체 ' + room.totalFloor + '층';
  }
  // 방, 욕실: "방 1개, 욕실 1개"
  var roomText = [room.rooms ? '방 ' + room.rooms + '개' : '', room.baths ? '욕실 ' + room.baths + '개' : '']
    .filter(Boolean).join(', ');
  // 입주 가능일: 날짜, 즉시 입주, 협의 가능
  var moveText = room.moveNow ? '즉시 입주' : (room.moveIn || '');
  if (room.moveNego) {
    moveText += (moveText ? ' (협의 가능)' : '협의 가능');
  }
  // 면적: ㎡와 평을 같이 (1평 = 3.3058㎡)
  var areaText = room.area ? room.area + '㎡ (약 ' + (room.area / 3.3058).toFixed(1) + '평)' : '';
  function known(v) { return v && v !== '미확인' ? v : ''; }

  var rows = [
    [isJeonse(room) ? '전세금' : '보증금 / 월세', isJeonse(room) ? formatManwon(room.deposit) + '만원' : formatManwon(room.deposit) + ' / ' + (Number(room.rent) || 0) + '만원'],
    ['관리비', feeText],
    ['전용면적', areaText],
    ['방 구성', roomText],
    ['층수', floorText],
    ['연식', room.age ? room.age + '년차' : ''],
    ['방향', known(room.direction) ? known(room.direction) + '향' : ''],
    ['반려동물', known(room.pet) === 'O' ? '가능' : (known(room.pet) === 'X' ? '불가' : '')],
    ['주차', known(room.parking) === 'O' ? '가능' : (known(room.parking) === 'X' ? '불가' : '')],
    ['입주 가능일', moveText],
    ['이동 시간', room.time ? room.time + '분' : ''],
    ['방문 일시', room.visitDate ? room.visitDate + (room.visitTime ? ' ' + formatVisitTime(room.visitTime) : '') : ''],
    ['중개사', (room.agent || room.phone) ? 'agent' : ''],
    ['계약 안전', room.safety || ''],
    ['특징', room.feature || ''],
    ['기타', room.etc || '']
  ];
  var dl = document.getElementById('detail-info');
  dl.innerHTML = '';
  var wideRows = ['계약 안전', '특징', '기타']; // 글이 길 수 있는 항목은 한 줄 전체를 쓴다
  rows.forEach(function (row) {
    if (!row[1]) {
      return;
    }
    // 항목 하나를 div로 묶어서 PC, 태블릿에서는 두 칸으로 나눠 보여준다
    var item = document.createElement('div');
    item.className = 'detail-info-item' + (wideRows.indexOf(row[0]) !== -1 ? ' is-wide' : '');
    var dt = document.createElement('dt');
    dt.textContent = row[0];
    var dd = document.createElement('dd');
    if (row[0] === '중개사') {
      // 중개사 이름 옆에 번호. 모바일에서는 번호 옆에 '전화' 버튼(tel: 링크)을 붙인다.
      if (room.agent) {
        var who = document.createElement('span');
        who.className = 'detail-agent-name';
        who.textContent = room.agent;
        dd.appendChild(who);
      }
      if (room.phone) {
        var plain = document.createElement('span');
        plain.className = 'detail-phone-text';
        plain.textContent = room.phone;
        dd.appendChild(plain);
        var call = document.createElement('a');
        call.className = 'detail-call';
        call.href = 'tel:' + String(room.phone).replace(/[^0-9+]/g, '');
        call.setAttribute('aria-label', (room.agent ? room.agent + ' ' : '') + room.phone + ' 전화 걸기');
        call.innerHTML = '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1.9.4 1.8.7 2.7a2 2 0 0 1-.5 2.1L8 9.8a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.7.7a2 2 0 0 1 1.7 2z"/></svg>';
        call.appendChild(document.createTextNode('전화'));
        dd.appendChild(call);
      }
    } else {
      dd.textContent = row[1];
    }
    item.appendChild(dt);
    item.appendChild(dd);
    dl.appendChild(item);
  });
}

function renderChecks(room) {
  // 상세 화면은 '요약'만: 전체 진행률, 묶음별 진행 막대, 다음에 확인할 항목 3개.
  // (전체 항목을 보고 체크하는 건 '체크하기' 화면에서)
  var custom = [];
  try {
    custom = JSON.parse(localStorage.getItem('checkItems')) || [];
  } catch (e) {
    custom = [];
  }
  var groups = CHECK_GROUPS.slice();
  if (custom.length) {
    groups.push({ title: '기타', items: custom });
  }
  var checked = room.checklist || {};
  var count = 0;
  var total = 0;
  var nextItems = []; // 아직 확인 안 한 항목 (앞에서부터)
  var rowsHtml = '';

  groups.forEach(function (group) {
    var done = group.items.filter(function (item) { return checked[item]; }).length;
    var percent = Math.round(done / group.items.length * 100);
    rowsHtml += '<div class="cs-row">' +
      '<span class="cs-name">' + group.title + '</span>' +
      '<span class="cs-bar"><span style="width:' + percent + '%"></span></span>' +
      '<span class="cs-num">' + done + '/' + group.items.length + '</span></div>';
    group.items.forEach(function (item) {
      if (!checked[item]) {
        nextItems.push(item);
      }
    });
    count += done;
    total += group.items.length;
  });

  var percentAll = total ? Math.round(count / total * 100) : 0;
  var nextHtml = nextItems.length
    ? '<div class="cs-next"><span class="cs-next-title">다음에 확인할 것</span>' +
      nextItems.slice(0, 3).map(function (item) { return '<span class="cs-next-item">' + item + '</span>'; }).join('') +
      (nextItems.length > 3 ? '<span class="cs-next-more">외 ' + (nextItems.length - 3) + '개</span>' : '') + '</div>'
    : '<div class="cs-next is-done">모든 항목을 확인했어요</div>';

  document.getElementById('detail-checks').innerHTML =
    '<div class="cs-top"><strong>' + percentAll + '%</strong><span>' + total + '개 중 ' + count + '개 확인</span></div>' +
    '<div class="cs-rows">' + rowsHtml + '</div>' + nextHtml;
  setText('detail-check-count', '');
}

function renderStars(room) {
  // 별점 요약: 평균을 크게, 항목별은 짧은 막대로. 메모는 두 줄 미리보기.
  var stars = room.stars || {};
  var sum = 0;
  var n = 0;
  var rowsHtml = DETAIL_STAR_ITEMS.map(function (name) {
    var value = Number(stars[name]) || 0;
    if (value > 0) {
      sum += value;
      n += 1;
    }
    return '<div class="ss-row"><span class="ss-name">' + name + '</span>' +
      '<span class="ss-bar"><span style="width:' + (value / 5 * 100) + '%"></span></span>' +
      '<span class="ss-num">' + (value || '-') + '</span></div>';
  }).join('');
  var avg = n ? (sum / n) : 0;
  document.getElementById('detail-stars').innerHTML =
    '<div class="ss-top"><strong>' + (n ? avg.toFixed(1) : '-') + '</strong>' +
    '<span class="ss-stars" aria-label="평균 ' + avg.toFixed(1) + '점">' +
    [1, 2, 3, 4, 5].map(function (i) { return '<i class="' + (i <= Math.round(avg) ? 'is-on' : '') + '">★</i>'; }).join('') +
    '</span><span class="ss-sub">' + (n ? '4개 항목 평균' : '아직 평가 전') + '</span></div>' +
    '<div class="ss-rows">' + rowsHtml + '</div>';
  setText('detail-star-avg', '');
  // 메모: '다음에 확인할 것'처럼 구분선 아래에 제목 + 내용 (왼쪽 정렬)
  var memoEl = document.getElementById('detail-memo');
  memoEl.innerHTML = '<span class="memo-block-title">현장 메모</span><span class="memo-block-text"></span>';
  memoEl.querySelector('.memo-block-text').textContent = room.memo || '작성한 메모가 없어요.';
  memoEl.classList.toggle('is-empty', !room.memo);
}

function renderMapLinks(address) {
  // 주소가 있으면 네이버 지도, 카카오맵 검색 링크를 만든다. 주소가 없으면 숨김.
  var box = document.getElementById('map-links');
  if (!address) {
    box.hidden = true;
    return;
  }
  var q = encodeURIComponent(address);
  document.getElementById('map-naver').href = 'https://map.naver.com/p/search/' + q;
  document.getElementById('map-kakao').href = 'https://map.kakao.com/link/search/' + q;
  box.hidden = false;
}

function updateRoomField(field, value) {
  // 지금 보고 있는 매물의 field 값을 바꿔 저장하고 화면을 다시 그린다.
  var id = getDetailId();
  var rooms = loadRooms();
  for (var i = 0; i < rooms.length; i++) {
    if (String(rooms[i].id) === String(id)) {
      rooms[i][field] = value;
      break;
    }
  }
  saveRooms(rooms);
  renderDetail();
}

function toggleLike() {
  // 찜하기: 누를 때마다 찜 / 찜 해제
  var room = findRoom(getDetailId());
  updateRoomField('liked', !room.liked);
}

function toggleClosed() {
  // 거래완료 처리: 누를 때마다 거래완료 / 다시 거래 중
  var room = findRoom(getDetailId());
  updateRoomField('closed', !room.closed);
}

function renderActions(room) {
  // 찜하기, 거래완료 버튼의 글자와 선택 표시를 맞춘다.
  var likeBtn = document.getElementById('like-btn');
  likeBtn.classList.toggle('is-on', Boolean(room.liked));
  likeBtn.setAttribute('aria-pressed', room.liked ? 'true' : 'false');
  likeBtn.querySelector('.like-text').textContent = room.liked ? '찜한 매물' : '찜하기';
  var closedBtn = document.getElementById('closed-btn');
  closedBtn.classList.toggle('is-on', Boolean(room.closed));
  closedBtn.setAttribute('aria-pressed', room.closed ? 'true' : 'false');
  closedBtn.textContent = room.closed ? '거래완료 취소' : '거래완료 처리';
}

function renderDetail() {
  // 매물 하나를 찾아 상세 화면 전체를 채운다.
  var id = getDetailId();
  var room = findRoom(id);
  if (!room) {
    document.querySelector('.detail-page').innerHTML = '<p class="room-empty-text">매물을 찾지 못했어요. <a href="./">홈으로</a></p>';
    document.querySelector('.bottom-bar').hidden = true;
    return;
  }
  // 점수, 순위는 거래 중인 매물끼리만 비교한다.
  var rooms = loadRooms().filter(function (r) { return !r.closed; });

  setText('detail-name', room.name || '이름 없는 매물');
  setText('detail-address', room.address || '');
  renderMapLinks(room.address);
  document.title = (room.name || '매물 상세') + ' · 자취방 선택 도우미';

  // 순위, 종합점수, 강점 태그 (평가 완료 매물만)
  var rankEl = document.getElementById('detail-rank');
  var scoreEl = document.getElementById('detail-score');
  var tagsEl = document.getElementById('detail-tags');
  tagsEl.innerHTML = '';
  if (room.closed) {
    rankEl.hidden = true;
    scoreEl.innerHTML = '<span class="room-score is-closed">거래완료</span>';
  } else if (isRoomEvaluated(room)) {
    var parts = calcScoreParts(room, rooms);
    var rank = getRoomRank(room, rooms);
    rankEl.hidden = !rank;
    rankEl.textContent = rank + '위';
    rankEl.classList.toggle('is-first', rank === 1);
    ['is-top', 'is-top1', 'is-top2', 'is-top3'].forEach(function (c) { rankEl.classList.remove(c); });
    if (rank >= 1 && rank <= 3) {
      rankEl.classList.add('is-top', 'is-top' + rank); // 1~3위는 메달 색
    }
    scoreEl.innerHTML = '<strong>' + parts.total + '</strong>점';
    tagsEl.appendChild(createScoreTags(parts.item));
  } else {
    rankEl.hidden = true;
    scoreEl.innerHTML = '<span class="room-score is-pending">평가 전</span>';
  }

  renderActions(room);
  renderPhotos(room);
  renderInfo(room);
  renderChecks(room);
  renderStars(room);

  var q = '?id=' + encodeURIComponent(room.id);
  document.getElementById('detail-check-link').href = 'checklist.html' + q;
  document.getElementById('detail-memo-link').href = 'memo.html' + q;
  document.getElementById('detail-edit-link').href = 'register.html' + q;
}

document.addEventListener('DOMContentLoaded', renderDetail);
// 체크리스트나 별점 화면에서 뒤로 돌아왔을 때 새 내용으로 다시 그림
window.addEventListener('pageshow', function (event) {
  if (event.persisted) {
    renderDetail();
  }
});
