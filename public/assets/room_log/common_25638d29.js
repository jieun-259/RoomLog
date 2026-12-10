/* ---------- 현장 체크리스트 기본 항목 (체크리스트 화면과 상세 화면에서 같이 사용) ----------
   방문 전 / 현장 확인 / 계약 전 세 묶음. 직접 추가한 항목은 '기타' 묶음으로 따로 보여 준다. */
var CHECK_GROUPS = [
  { title: '방문 전', items: [
    '대출 가능 상품 및 한도 확인',
    '보증보험 사전 확인',
    '정확한 호수·입주일 확인',
    '관리비 포함 항목 확인',
    '반려동물 확인',
    '주차 확인'
  ] },
  { title: '현장 확인', items: [
    '수압·배수',
    '온수·보일러 작동',
    '채광·환기',
    '소음·방음',
    '곰팡이·누수',
    '현관·방범',
    '창문·방충망·결로',
    '화장실 냄새·환풍기',
    '콘센트·전기·인터넷',
    '가전 작동 및 옵션 확인',
    '베란다·세탁기 공간',
    '가구 배치 실측',
    '계단·엘리베이터·짐 이동',
    '야간 골목·출근길 확인'
  ] },
  { title: '계약 전', items: [
    '등기부·선순위 확인',
    '집주인 신분·소유자 일치',
    '건축물대장·위반건축물 확인',
    '실거래가·전세가율 확인',
    '다가구 선순위 보증금 확인 (해당 시)',
    '임대인 세금 체납 확인',
    '보증보험 실제 가입 가능 여부 확인',
    '대출·보증보험 불가 시 계약금 반환 특약',
    '수리·옵션·관리비 특약',
    '잔금일 등기 재확인',
    '전입신고·확정일자 및 임대차신고 계획'
  ] }
];

// 묶음을 펼친 전체 기본 항목 목록
var DEFAULT_CHECK_ITEMS = CHECK_GROUPS.reduce(function (all, group) {
  return all.concat(group.items);
}, []);

var DEFAULT_ROOMS_DATA = [
  {
    id: 1,
    name: '상도동 햇살빌라',
    address: '서울 동작구 상도로 123',
    visitDate: '2026-11-25',
    visitTime: '14:00',
    deposit: 1000,
    rent: 52,
    fee: 5,
    area: 23,
    floor: 3,
    totalFloor: 5, rooms: 1, baths: 1, age: 8, direction: '남', pet: 'X', parking: 'O', moveIn: '2027-01-02', moveNego: true, agent: '상도공인중개사', phone: '02-812-1234', safety: '등기부등본 확인, 근저당 없음', feature: '풀옵션, 남향',
    time: 8,
    feeItems: ['수도', '인터넷'],
    etc: '관리자 010-1234-5678 / 수도·인터넷 관리비 포함',
    photo: 'img/sample/room1-1.jpg',
    photos: ['img/sample/room1-1.jpg', 'img/sample/room1-2.jpg', 'img/sample/room1-3.jpg'],
    stars: { 채광: 5, 방음: 3, 수압: 4, 청결: 4 },
    memo: '남향이라 낮에 햇빛이 잘 들어옴. 저녁 시간대 도로 소음 한 번 더 확인 필요.',
    checklist: { '보증보험 사전 확인': true, '정확한 호수·입주일 확인': true, '관리비 포함 항목 확인': true, '반려동물 확인': true, '주차 확인': true, '수압·배수': true, '온수·보일러 작동': true, '채광·환기': true, '곰팡이·누수': true, '현관·방범': true, '창문·방충망·결로': true, '콘센트·전기·인터넷': true, '가전 작동 및 옵션 확인': true, '등기부·선순위 확인': true, '집주인 신분·소유자 일치': true },
    evaluated: true,
    totalScore: 92
  },
  {
    id: 2,
    liked: true,
    name: '봉천동 청운하우스',
    address: '서울 관악구 청룡길 45',
    visitDate: '2026-11-23',
    visitTime: '11:30',
    deposit: 500,
    rent: 45,
    fee: 4,
    area: 20,
    floor: 2,
    totalFloor: 4, rooms: 1, baths: 1, age: 12, direction: '동', pet: 'O', parking: 'X', moveNow: true, agent: '봉천부동산', phone: '02-877-5678', feature: '반려동물 가능',
    time: 12,
    feeItems: ['수도'],
    etc: '',
    photo: 'img/sample/room2-1.jpg',
    photos: ['img/sample/room2-1.jpg', 'img/sample/room2-2.jpg'],
    stars: { 채광: 4, 방음: 4, 수압: 4, 청결: 3 },
    memo: '역까지 걸어서 가기 좋고 관리 상태가 깔끔함.',
    checklist: { '대출 가능 상품 및 한도 확인': true, '정확한 호수·입주일 확인': true, '관리비 포함 항목 확인': true, '반려동물 확인': true, '수압·배수': true, '채광·환기': true, '현관·방범': true, '화장실 냄새·환풍기': true, '베란다·세탁기 공간': true, '야간 골목·출근길 확인': true },
    evaluated: true,
    totalScore: 84
  },
  {
    id: 3,
    name: '흑석동 그린원룸',
    address: '서울 동작구 흑석로 77',
    visitDate: '2026-11-26',
    visitTime: '16:00',
    deposit: 2000,
    rent: 40,
    fee: 5,
    area: 19,
    floor: 4,
    totalFloor: 6, rooms: 1, baths: 1, age: 3, direction: '서', pet: 'X', parking: 'X', moveIn: '2026-12-20', feature: '신축, 대학가',
    time: 15,
    feeItems: ['인터넷', '청소비'],
    etc: '',
    photo: 'img/sample/room3-1.jpg',
    photos: ['img/sample/room3-1.jpg', 'img/sample/room3-2.jpg', 'img/sample/room3-3.jpg'],
    stars: { 채광: 3, 방음: 4, 수압: 3, 청결: 4 },
    memo: '월세가 저렴한 편이나 언덕길 확인 필요.',
    checklist: { '정확한 호수·입주일 확인': true, '관리비 포함 항목 확인': true, '수압·배수': true, '온수·보일러 작동': true, '채광·환기': true, '소음·방음': true, '콘센트·전기·인터넷': true, '가구 배치 실측': true, '등기부·선순위 확인': true, '건축물대장·위반건축물 확인': true, '실거래가·전세가율 확인': true },
    evaluated: true,
    totalScore: 78
  },
  {
    id: 4,
    name: '대방동 미소빌',
    address: '서울 영등포구 여의대방로 12',
    visitDate: '2026-11-28',
    visitTime: '10:00',
    deposit: 1000,
    rent: 48,
    fee: 5,
    area: 21,
    floor: 2,
    totalFloor: 5, rooms: 1, baths: 1, age: 15, direction: '미확인', pet: '미확인', parking: '미확인',
    time: 14,
    feeItems: [],
    etc: '',
    photo: 'img/sample/room4-1.jpg',
    photos: ['img/sample/room4-1.jpg', 'img/sample/room4-2.jpg'],
    stars: { 채광: 0, 방음: 0, 수압: 0, 청결: 0 },
    memo: '',
    evaluated: false,
    totalScore: null
  },
  {
    id: 5,
    name: '사당동 하늘채원룸',
    address: '서울 동작구 사당로 210',
    visitDate: '2026-12-01',
    visitTime: '13:30',
    deposit: 1000,
    rent: 55,
    fee: 7,
    area: 24,
    floor: 5,
    totalFloor: 7, rooms: 1, baths: 1, age: 5, direction: '남', pet: 'X', parking: 'O', moveIn: '2027-01-10', moveNego: true, agent: '사당하늘중개', phone: '02-585-2222', safety: '전입신고 가능', feature: '엘리베이터, 전망',
    time: 10,
    feeItems: ['수도', '인터넷', '청소비'],
    etc: '엘리베이터 있음 / 관리자 010-2222-3333',
    photo: 'img/sample/room5-1.jpg',
    photos: ['img/sample/room5-1.jpg', 'img/sample/room5-2.jpg'],
    stars: { 채광: 5, 방음: 4, 수압: 5, 청결: 4 },
    memo: '오늘 방문. 5층이라 전망이 좋고 엘리베이터 있음. 월세가 조금 비쌈.',
    checklist: { '보증보험 사전 확인': true, '정확한 호수·입주일 확인': true, '관리비 포함 항목 확인': true, '주차 확인': true, '수압·배수': true, '온수·보일러 작동': true, '채광·환기': true, '현관·방범': true, '계단·엘리베이터·짐 이동': true, '가전 작동 및 옵션 확인': true },
    evaluated: true
  },
  {
    id: 6,
    name: '노량진 스카이텔',
    address: '서울 동작구 노량진로 88',
    visitDate: '2026-12-03',
    visitTime: '15:00',
    deposit: 300,
    rent: 40,
    fee: 6,
    area: 17,
    floor: 4,
    totalFloor: 6, rooms: 1, baths: 1, age: 10, direction: '북', pet: 'X', parking: 'X', moveNow: true, agent: '노량진역부동산', phone: '02-813-3333', feature: '역세권',
    time: 6,
    feeItems: ['수도', '전기', '인터넷'],
    etc: '',
    photo: 'img/sample/room6-1.jpg',
    photos: ['img/sample/room6-1.jpg', 'img/sample/room6-2.jpg'],
    stars: { 채광: 3, 방음: 2, 수압: 3, 청결: 4 },
    memo: '역에서 가깝고 저렴함. 방이 좁고 방음이 약함.',
    checklist: { '정확한 호수·입주일 확인': true, '관리비 포함 항목 확인': true, '채광·환기': true, '곰팡이·누수': true, '수압·배수': true, '소음·방음': true, '야간 골목·출근길 확인': true },
    evaluated: true
  },
  {
    id: 7,
    name: '신림동 다온하우스',
    address: '서울 관악구 신림로 301',
    visitDate: '2026-12-06',
    visitTime: '11:00',
    deposit: 1500,
    rent: 43,
    fee: 5,
    area: 26,
    floor: 3,
    totalFloor: 4, rooms: 2, baths: 1, age: 9, direction: '동', pet: 'O', parking: 'O', moveIn: '2027-02-01',
    time: 20,
    feeItems: ['수도'],
    etc: '오전 11시 방문 예정',
    photo: 'img/sample/room7-1.jpg',
    photos: ['img/sample/room7-1.jpg', 'img/sample/room7-2.jpg'],
    stars: { 채광: 0, 방음: 0, 수압: 0, 청결: 0 },
    memo: '',
    checklist: { '정확한 호수·입주일 확인': true, '반려동물 확인': true },
    evaluated: false
  },
  {
    id: 8,
    name: '흑석동 리버뷰',
    address: '서울 동작구 흑석한강로 15',
    visitDate: '2026-12-06',
    visitTime: '17:30',
    deposit: 2000,
    rent: 50,
    fee: 8,
    area: 28,
    floor: 6,
    totalFloor: 8, rooms: 1, baths: 1, age: 2, direction: '남', pet: '미확인', parking: 'O', moveNego: true, feature: '한강뷰, 신축',
    time: 15,
    feeItems: ['수도', '가스', '인터넷', '주차'],
    etc: '오후 3시 방문 예정 / 한강 쪽 창문',
    photo: 'img/sample/room8-1.jpg',
    photos: ['img/sample/room8-1.jpg', 'img/sample/room8-2.jpg'],
    stars: { 채광: 0, 방음: 0, 수압: 0, 청결: 0 },
    memo: '',
    checklist: { '정확한 호수·입주일 확인': true, '관리비 포함 항목 확인': true, '보증보험 사전 확인': true },
    evaluated: false
  },
  {
    id: 9,
    name: '상도동 다솜원룸',
    address: '서울 동작구 상도로 55',
    visitDate: '2026-11-20',
    visitTime: '14:30',
    deposit: 500,
    rent: 42,
    fee: 5,
    area: 19,
    floor: 2,
    totalFloor: 4,
    rooms: 1,
    baths: 1,
    age: 11,
    direction: '동',
    pet: 'X',
    parking: 'X',
    moveNow: true,
    agent: '다솜부동산',
    phone: '02-822-4455',
    feature: '숭실대 도보 10분',
    time: 9,
    feeItems: ['수도', '인터넷'],
    photo: 'img/sample/room3-1.jpg',
    photos: ['img/sample/room3-1.jpg', 'img/sample/room1-2.jpg'],
    stars: { 채광: 3, 방음: 3, 수압: 4, 청결: 4 },
    memo: '가격은 괜찮았는데 다른 사람이 먼저 계약함.',
    checklist: { '정확한 호수·입주일 확인': true, '관리비 포함 항목 확인': true, 수압·배수: true, 채광·환기: true, 현관·방범: true },
    evaluated: true,
    liked: true,
    closed: true
  },
  {
    id: 10,
    name: '대방동 해오름빌',
    address: '서울 동작구 대방동길 21',
    visitDate: '2026-11-18',
    visitTime: '10:30',
    deposit: 1000,
    rent: 47,
    fee: 6,
    area: 22,
    floor: 3,
    totalFloor: 5,
    rooms: 1,
    baths: 1,
    age: 14,
    direction: '남',
    pet: 'O',
    parking: 'X',
    moveIn: '2026-12-20',
    agent: '대방역공인중개사',
    phone: '02-814-7788',
    time: 13,
    feeItems: ['수도', '가스'],
    photo: 'img/sample/room7-1.jpg',
    photos: ['img/sample/room7-1.jpg', 'img/sample/room7-2.jpg'],
    stars: { 채광: 4, 방음: 2, 수압: 3, 청결: 3 },
    memo: '계약 완료되어 매물 내려감.',
    checklist: { '정확한 호수·입주일 확인': true, '반려동물 확인': true, 수압·배수: true, 소음·방음: true, 곰팡이·누수: true },
    evaluated: true,
    closed: true
  },
  {
    id: 11,
    name: '노량진 고시원로하우스',
    address: '서울 동작구 노량진로 140',
    visitDate: '2026-12-04',
    visitTime: '16:30',
    deposit: 300,
    rent: 38,
    fee: 4,
    area: 15,
    floor: 4,
    totalFloor: 6,
    rooms: 1,
    baths: 1,
    age: 18,
    direction: '미확인',
    pet: 'X',
    parking: 'X',
    moveNow: true,
    agent: '노량진역부동산',
    phone: '02-813-3333',
    time: 5,
    feeItems: ['수도', '전기', '인터넷'],
    photo: 'img/sample/room6-2.jpg',
    photos: ['img/sample/room6-2.jpg'],
    checklist: { '정확한 호수·입주일 확인': true },
    evaluated: false
  },
  {
    id: 12,
    name: '신대방 그린빌',
    address: '서울 동작구 신대방길 33',
    visitDate: '2026-12-08',
    visitTime: '13:00',
    deposit: 12000,
    rent: 0,
    dealType: '전세',
    fee: 5,
    area: 21,
    floor: 2,
    totalFloor: 4,
    rooms: 1,
    baths: 1,
    age: 6,
    direction: '남',
    pet: 'O',
    parking: 'O',
    moveIn: '2027-01-05',
    moveNego: true,
    agent: '신대방그린공인',
    phone: '02-833-1212',
    feature: '반려동물 가능, 주차 가능',
    time: 15,
    feeItems: ['수도', '인터넷', '주차'],
    photo: 'img/sample/room2-2.jpg',
    photos: ['img/sample/room2-2.jpg', 'img/sample/room8-2.jpg'],
    checklist: { '정확한 호수·입주일 확인': true, '반려동물 확인': true, '주차 확인': true, '보증보험 사전 확인': true },
    evaluated: false,
    liked: true
  },
  {
    id: 13,
    name: '봉천동 샤로수원룸',
    address: '서울 관악구 관악로14길 9',
    visitDate: '2026-12-10',
    visitTime: '15:30',
    deposit: 500,
    rent: 50,
    fee: 7,
    area: 20,
    floor: 3,
    totalFloor: 5,
    rooms: 1,
    baths: 1,
    age: 9,
    direction: '서',
    pet: '미확인',
    parking: 'X',
    moveIn: '2026-12-28',
    time: 16,
    feeItems: ['수도', '인터넷', '청소비'],
    photo: 'img/sample/room4-2.jpg',
    photos: ['img/sample/room4-2.jpg', 'img/sample/room4-1.jpg'],
    evaluated: false
  },
  {
    id: 14,
    name: '흑석동 중앙대앞 투룸',
    address: '서울 동작구 흑석로 102',
    visitDate: '2026-11-29',
    visitTime: '12:00',
    deposit: 3000,
    rent: 60,
    fee: 8,
    area: 33,
    floor: 4,
    totalFloor: 5,
    rooms: 2,
    baths: 1,
    age: 12,
    direction: '남',
    pet: 'O',
    parking: 'O',
    moveIn: '2027-02-01',
    moveNego: true,
    agent: '흑석중앙부동산',
    phone: '02-815-9090',
    safety: '등기부등본 확인, 근저당 소액',
    feature: '투룸, 넓은 거실',
    time: 18,
    feeItems: ['수도', '인터넷', 'TV'],
    etc: '룸메이트와 같이 살 경우 고려',
    photo: 'img/sample/room1-3.jpg',
    photos: ['img/sample/room1-3.jpg', 'img/sample/room3-3.jpg', 'img/sample/room8-1.jpg'],
    stars: { 채광: 5, 방음: 4, 수압: 4, 청결: 5 },
    memo: '넓고 깨끗함. 혼자 살기엔 월세가 부담. 같이 살 사람 있으면 1순위.',
    checklist: { '대출 가능 상품 및 한도 확인': true, '보증보험 사전 확인': true, '정확한 호수·입주일 확인': true, '관리비 포함 항목 확인': true, '반려동물 확인': true, '주차 확인': true, 수압·배수: true, '온수·보일러 작동': true, 채광·환기: true, 소음·방음: true, 곰팡이·누수: true, 창문·방충망·결로: true, '가구 배치 실측': true, '등기부·선순위 확인': true, '집주인 신분·소유자 일치': true, '실거래가·전세가율 확인': true },
    evaluated: true,
    liked: true
  },
  {
    id: 15,
    name: '사당동 이수역 오피스텔',
    address: '서울 동작구 동작대로 89',
    visitDate: '2026-11-27',
    visitTime: '18:00',
    deposit: 1000,
    rent: 65,
    fee: 12,
    area: 26,
    floor: 9,
    totalFloor: 15,
    rooms: 1,
    baths: 1,
    age: 4,
    direction: '동',
    pet: 'X',
    parking: 'O',
    moveIn: '2026-12-15',
    agent: '이수역센트럴공인',
    phone: '02-591-6060',
    safety: '전입신고 가능, 보증보험 가입 가능',
    feature: '오피스텔, 보안 좋음, 역 1분',
    time: 7,
    feeItems: ['수도', '전기', '인터넷', 'TV'],
    etc: '관리비가 높은 편',
    photo: 'img/sample/room5-2.jpg',
    photos: ['img/sample/room5-2.jpg', 'img/sample/room5-1.jpg'],
    stars: { 채광: 4, 방음: 5, 수압: 5, 청결: 5 },
    memo: '시설은 제일 좋은데 관리비 포함하면 너무 비쌈.',
    checklist: { '보증보험 사전 확인': true, '정확한 호수·입주일 확인': true, '관리비 포함 항목 확인': true, '주차 확인': true, 수압·배수: true, '온수·보일러 작동': true, 소음·방음: true, 현관·방범: true, 콘센트·전기·인터넷: true, '가전 작동 및 옵션 확인': true, '보증보험 실제 가입 가능 여부 확인': true },
    evaluated: true
  },
  {
    id: 16,
    name: '상도동 숭실대입구 원룸',
    address: '서울 동작구 상도로 369',
    visitDate: '2026-12-15',
    visitTime: '11:00',
    deposit: 500,
    rent: 44,
    fee: 5,
    area: 18,
    floor: 1,
    totalFloor: 4,
    rooms: 1,
    baths: 1,
    age: 20,
    direction: '북',
    pet: 'X',
    parking: 'X',
    moveNego: true,
    time: 4,
    feeItems: ['수도'],
    photo: 'img/sample/room8-2.jpg',
    photos: ['img/sample/room8-2.jpg'],
    evaluated: false
  }
];

// 예전 체크리스트 항목 이름 → 새 항목 이름 (이미 저장된 체크 기록을 살리기 위해)
var OLD_CHECK_NAMES = {
  '대출 가능 상품과 한도 확인': '대출 가능 상품 및 한도 확인',
  '정확한 호수와 입주일 확인': '정확한 호수·입주일 확인',
  '반려동물 가능 여부 확인': '반려동물 확인',
  '주차 가능 여부 확인': '주차 확인',
  '수압, 배수': '수압·배수',
  '온수, 보일러 작동': '온수·보일러 작동',
  '채광, 환기': '채광·환기',
  '소음, 방음': '소음·방음',
  '곰팡이, 누수': '곰팡이·누수',
  '현관, 방범': '현관·방범',
  '창문, 방충망, 결로': '창문·방충망·결로',
  '화장실 냄새, 환풍기': '화장실 냄새·환풍기',
  '콘센트, 전기, 인터넷': '콘센트·전기·인터넷',
  '가전 작동과 옵션 확인': '가전 작동 및 옵션 확인',
  '베란다, 세탁기 공간': '베란다·세탁기 공간',
  '계단, 엘리베이터, 짐 옮기기': '계단·엘리베이터·짐 이동',
  '밤 골목길과 출근길 확인': '야간 골목·출근길 확인',
  '등기부등본과 선순위 확인': '등기부·선순위 확인',
  '집주인 신분과 소유자 일치': '집주인 신분·소유자 일치',
  '건축물대장과 위반건축물 확인': '건축물대장·위반건축물 확인',
  '실거래가와 전세가율 확인': '실거래가·전세가율 확인',
  '대출, 보증보험 불가 시 계약금 반환 특약': '대출·보증보험 불가 시 계약금 반환 특약',
  '수리, 옵션, 관리비 특약': '수리·옵션·관리비 특약',
  '전입신고, 확정일자, 임대차신고 계획': '전입신고·확정일자 및 임대차신고 계획',
  '햇빛이 잘 들어온다': '채광·환기',
  '환기가 잘 된다': '채광·환기',
  '수압이 충분하다': '수압·배수',
  '곰팡이나 얼룩이 없다': '곰팡이·누수',
  '소음이 심하지 않다': '소음·방음',
  '도어락이 있다': '현관·방범'
};

function upgradeChecklist(room) {
  // 예전 이름으로 저장된 체크 기록을 새 이름으로 옮긴다.
  if (!room || !room.checklist) {
    return room;
  }
  Object.keys(OLD_CHECK_NAMES).forEach(function (oldName) {
    if (room.checklist[oldName]) {
      room.checklist[OLD_CHECK_NAMES[oldName]] = true;
    }
    delete room.checklist[oldName];
  });
  return room;
}

function addSampleVisitTime(room) {
  // 방문 시간이 생기기 전에 저장된 예시 매물에는 예시 시간을 채워 준다.
  // (사용자가 직접 지운 경우 visitTime이 ''로 남아 있으니 건드리지 않음)
  if (room && room.visitTime === undefined && room.visitDate) {
    var sample = DEFAULT_ROOMS_DATA.filter(function (r) {
      return String(r.id) === String(room.id) && r.visitDate === room.visitDate;
    })[0];
    if (sample && sample.visitTime) {
      room.visitTime = sample.visitTime;
    }
  }
  return room;
}

/* ---------- 월세 / 전세 ----------
   dealType이 '전세'면 월세 없이 전세금(deposit)만 있다. 없으면 월세로 본다. */
var JEONSE_RATE = 0.05; // 전세금을 한 달 비용으로 바꿀 때 쓰는 연 이율 (가정값 5%)

function hasStarRating(room) {
  // 평가 완료 기준: 별점(채광, 방음, 수압, 청결)을 하나라도 줬는지
  // 종합점수의 '집 상태'가 별점으로 계산되므로, 별점이 있어야 점수를 매긴다.
  if (!room || !room.stars) {
    return false;
  }
  return Object.keys(room.stars).some(function (key) {
    return Number(room.stars[key]) > 0;
  });
}

function isJeonse(room) {
  return Boolean(room) && room.dealType === '전세';
}

function formatManwon(n) {
  // 만원 단위 숫자를 "1억 2,000"처럼 읽기 쉽게
  n = Number(n) || 0;
  if (n >= 10000) {
    var eok = Math.floor(n / 10000);
    var rest = n % 10000;
    return eok + '억' + (rest ? ' ' + rest.toLocaleString('ko-KR') : '');
  }
  return n.toLocaleString('ko-KR');
}

function formatPrice(room) {
  // 카드, 상세 등에 보여 줄 가격 글자
  if (isJeonse(room)) {
    return '전세 ' + formatManwon(room.deposit);
  }
  return '보증금 ' + formatManwon(room.deposit) + ' / 월세 ' + (Number(room.rent) || 0).toLocaleString('ko-KR');
}

function monthlyCost(room) {
  // 가격 점수와 '가격 낮은순' 정렬에 쓰는 한 달 비용 (만원)
  // 월세: 월세 + 관리비 / 전세: 전세금 × 연 5% ÷ 12 + 관리비
  var fee = Number(room.fee) || 0;
  if (isJeonse(room)) {
    return (Number(room.deposit) || 0) * JEONSE_RATE / 12 + fee;
  }
  return (Number(room.rent) || 0) + fee;
}

function formatVisitTime(time) {
  // "14:00" → "오후 2:00", 시간이 없으면 ''
  if (!time) {
    return '';
  }
  var h = Number(time.slice(0, 2));
  var m = time.slice(3, 5);
  return (h < 12 ? '오전 ' : '오후 ') + (h % 12 === 0 ? 12 : h % 12) + ':' + m;
}

function loadRooms() {
  // localStorage의 "rooms" 키에서 매물 배열을 불러온다.
  try {
    var raw = localStorage.getItem('rooms');
    if (raw === null) {
      return DEFAULT_ROOMS_DATA.map(function (room) {
        return Object.assign({}, room, {
          feeItems: Array.isArray(room.feeItems) ? room.feeItems.slice() : [],
          checklist: Object.assign({}, room.checklist)
        });
      });
    }
    var parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      return parsed.map(upgradeChecklist).map(addSampleVisitTime);
    }
  } catch (e) {
    // localStorage 읽기 오류 시 기본 목록 반환
  }
  return DEFAULT_ROOMS_DATA.slice();
}

function saveRooms(rooms) {
  // 전달받은 매물 배열을 JSON 문자열로 변환해 localStorage의 "rooms" 키에 저장한다.
  try {
    localStorage.setItem('rooms', JSON.stringify(rooms));
    return true;
  } catch (e) {
    return false;
  }
}

function findRoom(id) {
  // 매물 목록에서 id가 일치하는 매물 객체를 찾아 반환한다.
  var rooms = loadRooms();
  for (var i = 0; i < rooms.length; i++) {
    if (String(rooms[i].id) === String(id)) {
      return rooms[i];
    }
  }
  return null;
}

function openMenu() {
  // 모바일 햄버거 메뉴(.side-menu)와 반투명 배경(.menu-dim)을 연다.
  var sideMenu = document.querySelector('.side-menu');
  var menuDim = document.querySelector('.menu-dim');
  var menuBtn = document.querySelector('.menu-btn');

  if (sideMenu) {
    sideMenu.classList.add('is-open');
  }
  if (menuDim) {
    menuDim.classList.add('is-open');
    menuDim.setAttribute('aria-hidden', 'false');
  }
  if (menuBtn) {
    menuBtn.setAttribute('aria-expanded', 'true');
  }
  document.body.style.overflow = 'hidden';
}

function closeMenu() {
  // 모바일 햄버거 메뉴(.side-menu)와 반투명 배경(.menu-dim)을 닫는다.
  var sideMenu = document.querySelector('.side-menu');
  var menuDim = document.querySelector('.menu-dim');
  var menuBtn = document.querySelector('.menu-btn');

  if (sideMenu) {
    sideMenu.classList.remove('is-open');
  }
  if (menuDim) {
    menuDim.classList.remove('is-open');
    menuDim.setAttribute('aria-hidden', 'true');
  }
  if (menuBtn) {
    menuBtn.setAttribute('aria-expanded', 'false');
  }
  document.body.style.overflow = '';
}

function setupInnerBackButton() {
  // 체크리스트, 메모와 별점은 아래 메뉴 화면이라 왼쪽 위가 햄버거지만,
  // 상세나 홈 카드에서 특정 매물(?id=)을 들고 들어온 경우는 '안으로 들어간 화면'으로 보고 '<'를 보여 준다.
  var page = location.pathname.split('/').pop();
  var roomId = new URLSearchParams(location.search).get('id');
  if ((page !== 'checklist.html' && page !== 'memo.html') || !roomId) {
    return;
  }
  var menuBtn = document.querySelector('.app-header .menu-btn');
  if (!menuBtn) {
    return;
  }
  var back = document.createElement('a');
  back.className = 'back-btn';
  back.href = 'detail.html?id=' + encodeURIComponent(roomId);
  back.setAttribute('aria-label', '뒤로 가기');
  back.innerHTML = '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><polyline points="15 18 9 12 15 6"></polyline></svg>';
  back.onclick = function (e) {
    // 같은 사이트의 직전 화면(상세, 홈 등)이 있으면 그곳으로, 없으면 그 매물 상세로
    if (document.referrer && document.referrer.indexOf(location.origin) === 0 && history.length > 1) {
      e.preventDefault();
      history.back();
    }
  };
  menuBtn.replaceWith(back);
}
document.addEventListener('DOMContentLoaded', setupInnerBackButton);

document.addEventListener('keydown', function (event) {
  if (event.key === 'Escape') {
    closeMenu();
  }
});

document.addEventListener('click', function (event) {
  if (event.target.closest('.side-menu-link')) {
    closeMenu();
  }
});

window.addEventListener('resize', function () {
  if (window.innerWidth >= 1024) {
    closeMenu();
  }
});

/* =========================================================
   데이터 공유: JSON 파일로 저장하고 불러오기
   ========================================================= */

function buildExportData() {
  // 매물, 가중치, 고른 추천 조합, 직접 추가한 체크 항목, 홈 정렬 기준을 하나의 객체로 묶는다.
  // 화면 모드, 컬러 팔레트, 사이드바 접힘은 기기마다 다른 설정이라 넣지 않는다.
  function read(key, fallback) {
    try {
      var parsed = JSON.parse(localStorage.getItem(key));
      return parsed === null ? fallback : parsed;
    } catch (e) {
      return fallback;
    }
  }
  return {
    app: '자취방 선택 도우미',
    version: 2,
    exportedAt: new Date().toISOString(),
    rooms: loadRooms(),
    weights: read('weights', { price: 8, dist: 6, area: 3, env: 3 }),
    weightPreset: read('weightPreset', null),
    checkItems: read('checkItems', []),
    homeSort: localStorage.getItem('homeSort') || 'score'
  };
}

function exportData() {
  // 현재 데이터를 JSON 파일로 저장한다. (아티팩트에서는 downloads 기능, 일반 브라우저에서는 파일 다운로드)
  var json = JSON.stringify(buildExportData(), null, 2);
  var d = new Date();
  var filename = 'jachwi-data-' + d.getFullYear() + String(d.getMonth() + 1).padStart(2, '0') + String(d.getDate()).padStart(2, '0') + '.json';

  function fallbackDownload() {
    var blob = new Blob([json], { type: 'application/json' });
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
    showDataStatus('JSON 파일을 저장했어요.');
  }

  if (window.claude && typeof window.claude.use === 'function') {
    window.claude.use('downloads').then(function (downloads) {
      if (!downloads) {
        fallbackDownload();
        return;
      }
      return downloads.save({ filename: filename, data: json }).then(function () {
        showDataStatus('JSON 파일을 저장했어요.');
      });
    }).catch(function () {
      showDataStatus('저장이 취소됐어요.');
    });
  } else {
    fallbackDownload();
  }
}

function importData(file) {
  // 선택한 JSON 파일을 읽어 매물, 가중치, 체크 항목을 덮어쓴다.
  if (!file) {
    return;
  }
  var reader = new FileReader();
  reader.onload = function () {
    try {
      var data = JSON.parse(reader.result);
      if (!data || !Array.isArray(data.rooms)) {
        showDataStatus('이 앱에서 저장한 JSON 파일이 아니에요.');
        return;
      }
      saveRooms(data.rooms);
      if (data.weights && typeof data.weights === 'object') {
        localStorage.setItem('weights', JSON.stringify(data.weights));
      }
      if (Array.isArray(data.checkItems)) {
        localStorage.setItem('checkItems', JSON.stringify(data.checkItems));
      }
      // version 2부터 들어간 값 (예전 파일에는 없으면 건너뜀)
      if (typeof data.weightPreset === 'number') {
        localStorage.setItem('weightPreset', String(data.weightPreset));
      } else {
        localStorage.removeItem('weightPreset');
      }
      if (typeof data.homeSort === 'string') {
        localStorage.setItem('homeSort', data.homeSort);
      }
      showDataStatus('매물 ' + data.rooms.length + '곳을 불러왔어요.');
      if (typeof renderWeightSummary === 'function') {
        renderWeightSummary();
      }
      if (typeof renderRoomList === 'function') {
        renderRoomList();
      }
    } catch (e) {
      showDataStatus('파일을 읽지 못했어요. JSON 형식을 확인해 주세요.');
    }
  };
  reader.readAsText(file);
}

/* ---------- 잠깐 떴다가 사라지는 알림 (모든 화면 공통) ----------
   showToast('저장했어요.') 처럼 쓰면 화면 아래에 2.5초 동안 보였다가 사라진다. */
var toastTimer = null;

function showToast(message) {
  if (!message) {
    return;
  }
  var el = document.getElementById('app-toast');
  if (!el) {
    el = document.createElement('p');
    el.id = 'app-toast';
    el.className = 'app-toast';
    el.setAttribute('role', 'status');
    document.body.appendChild(el);
  }
  el.textContent = message;
  el.hidden = false;
  el.classList.remove('is-show');
  void el.offsetWidth; // 같은 알림이 연달아 떠도 다시 올라오는 효과가 보이게
  el.classList.add('is-show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(function () { el.hidden = true; }, 2500);
}

function showDataStatus(message) {
  // 데이터 공유 영역 아래에 결과 메시지를 보여 준다.
  showToast(message);
}

/* =========================================================
   데이터 초기화 (설정 화면)
   ========================================================= */

var pendingResetMode = null;

function openResetDialog(mode) {
  // 초기화 전에 "되돌릴 수 없다"는 확인 다이얼로그를 연다.
  pendingResetMode = mode;
  var dialog = document.getElementById('reset-dialog');
  var desc = document.getElementById('reset-dialog-desc');
  var confirmBtn = document.getElementById('reset-confirm-btn');
  if (desc) {
    desc.textContent = mode === 'sample'
      ? '지금 매물, 가중치, 직접 추가한 체크 항목을 지우고 처음 예시 매물로 되돌려요.'
      : '등록한 매물을 모두 지우고, 가중치와 직접 추가한 체크 항목도 기본값으로 되돌려요.';
  }
  if (confirmBtn) {
    confirmBtn.textContent = mode === 'sample' ? '예시로 되돌리기' : '모두 지우기';
  }
  if (dialog) {
    dialog.hidden = false;
    var cancel = document.getElementById('reset-cancel-btn');
    if (cancel) {
      cancel.focus();
    }
  }
}

function closeResetDialog() {
  // 확인 다이얼로그를 닫는다.
  pendingResetMode = null;
  var dialog = document.getElementById('reset-dialog');
  if (dialog) {
    dialog.hidden = true;
  }
}

function confirmReset() {
  // 다이얼로그에서 확인을 누르면 실제로 초기화한다.
  var mode = pendingResetMode;
  closeResetDialog();
  if (mode) {
    resetData(mode);
  }
}

function resetData(mode) {
  // mode가 'sample'이면 처음 예시 매물 4곳으로, 'empty'면 매물을 모두 지운다.
  // 가중치와 직접 추가한 체크 항목도 기본값으로 되돌린다.
  try {
    if (mode === 'sample') {
      localStorage.removeItem('rooms');
    } else {
      localStorage.setItem('rooms', '[]');
    }
    localStorage.removeItem('weights');
    localStorage.removeItem('weightPreset');
    localStorage.removeItem('checkItems');
  } catch (e) {
    // 저장소를 쓸 수 없는 환경
  }
  showToast(mode === 'sample' ? '처음 예시 매물과 기본 가중치로 되돌렸어요.' : '매물을 모두 지우고 가중치를 기본값으로 되돌렸어요.');
  if (typeof renderWeightSummary === 'function') {
    renderWeightSummary();
  }
}

document.addEventListener('keydown', function (event) {
  if (event.key === 'Escape' && pendingResetMode) {
    closeResetDialog();
  }
});

function linkBackToDetail() {
  // 주소에 ?id= 가 있으면(상세 화면에서 들어온 경우) 뒤로 가기와 저장 버튼이 상세 화면으로 돌아가게 한다.
  var id = new URLSearchParams(window.location.search).get('id');
  if (!id || !findRoom(id)) {
    return;
  }
  var url = 'detail.html?id=' + encodeURIComponent(id);
  document.querySelectorAll('.back-btn, .bottom-bar a.btn-primary').forEach(function (link) {
    link.href = url;
  });
}

/* ---------- 사이드바: 메뉴 아이콘 + 접기 (태블릿, PC) ---------- */
var SIDE_ICONS = {
  './': '<path d="M4 10.5 12 4l8 6.5V20H4z"/><path d="M10 20v-5h4v5"/>',
  'register.html': '<rect x="4" y="4" width="16" height="16" rx="3"/><path d="M12 8.5v7M8.5 12h7"/>',
  'checklist.html': '<rect x="5" y="4" width="14" height="17" rx="2.5"/><path d="M9 4.5V3h6v1.5"/><path d="M9 11l2 2 4-4"/><path d="M9 17h6"/>',
  'memo.html': '<path d="M12 4.5l2.2 4.5 5 .7-3.6 3.5.9 4.9-4.5-2.4-4.5 2.4.9-4.9L4.8 9.7l5-.7z"/>',
  'calendar.html': '<rect x="4" y="5" width="16" height="15" rx="2.5"/><path d="M4 10h16M9 3v4M15 3v4"/>',
  'settings.html': '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>'
};

function svgIcon(path) {
  return '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + path + '</svg>';
}

function setupSidebar() {
  // 메뉴마다 아이콘을 붙이고, 맨 아래에 '사이드바 접기' 버튼을 만든다.
  var menu = document.querySelector('.side-menu');
  if (!menu || menu.querySelector('.sidebar-toggle')) {
    return;
  }
  menu.querySelectorAll('.side-menu-link').forEach(function (link) {
    if (link.querySelector('.side-icon')) {
      return; // HTML에 아이콘이 이미 들어 있으면 그대로 둔다
    }
    var text = link.textContent.trim();
    var icon = SIDE_ICONS[link.getAttribute('href')] || '';
    link.innerHTML = '<span class="side-icon">' + svgIcon(icon) + '</span><span class="side-label">' + text + '</span>';
    link.setAttribute('title', text); // 접혔을 때 마우스를 올리면 이름이 보이도록
  });

  // 로고 옆에 한 줄 소개 붙이기
  var brand = menu.querySelector('.side-menu-brand');
  if (brand && !brand.querySelector('.brand-sub')) {
    var name = brand.textContent.trim();
    var img = brand.querySelector('img');
    brand.innerHTML = '';
    if (img) {
      brand.appendChild(img);
    }
    brand.insertAdjacentHTML('beforeend', '<span class="brand-text"><span class="brand-name">' + name + '</span><span class="brand-sub">발품 판 방을 한눈에 비교</span></span>');
  }

  var toggle = document.createElement('button');
  toggle.type = 'button';
  toggle.className = 'sidebar-toggle';
  toggle.innerHTML = '<span class="side-icon">' + svgIcon('<rect x="4" y="4" width="16" height="16" rx="3"/><path d="M9 4v16"/><path d="M15 9.5 12.5 12l2.5 2.5"/>') + '</span><span class="side-label">사이드바 접기</span>';
  toggle.onclick = toggleSidebar;
  menu.appendChild(toggle);

  // 처음 상태: 저장한 값이 있으면 그대로, 없으면 태블릿은 접힘, PC는 펼침
  var saved = null;
  try {
    saved = localStorage.getItem('sidebarCollapsed');
  } catch (e) {
    saved = null;
  }
  var collapsed = saved === null ? window.innerWidth < 1024 : saved === 'true';
  applySidebar(collapsed);
}

function applySidebar(collapsed) {
  // 사이드바를 접거나 편다. (body에 sidebar-collapsed 클래스)
  document.documentElement.classList.toggle('sidebar-collapsed', collapsed);
  var toggle = document.querySelector('.sidebar-toggle');
  if (toggle) {
    toggle.querySelector('.side-label').textContent = collapsed ? '사이드바 펼치기' : '사이드바 접기';
    toggle.setAttribute('title', collapsed ? '사이드바 펼치기' : '사이드바 접기');
    toggle.setAttribute('aria-expanded', collapsed ? 'false' : 'true');
  }
}

function toggleSidebar() {
  // 접기 버튼: 지금 상태를 반대로 바꾸고 기억한다.
  var collapsed = !document.documentElement.classList.contains('sidebar-collapsed');
  applySidebar(collapsed);
  try {
    localStorage.setItem('sidebarCollapsed', String(collapsed));
  } catch (e) {
    // 저장 실패 시 이번 화면에서만 적용
  }
}

document.addEventListener('DOMContentLoaded', setupSidebar);


/* ---------- 매물 고르기 팝업 (체크리스트, 메모와 별점 화면의 '매물 선택') ----------
   드롭다운 대신 버튼을 누르면 레이어 팝업이 뜨고, 매물을 사진 카드로 보고 고른다.
   기존 <select>는 숨겨 두고 값만 바꾼 뒤 change 이벤트를 보내서
   각 화면의 기존 코드(renderChecklist, loadMemoRoom)가 그대로 동작하게 한다. */
function setupRoomPicker(selectId) {
  var selectEl = document.getElementById(selectId);
  if (!selectEl || selectEl.dataset.picker) {
    return;
  }
  selectEl.dataset.picker = 'on';
  selectEl.classList.add('picker-hidden-select');

  var btn = document.createElement('button');
  btn.type = 'button';
  btn.className = 'room-picker-btn';
  btn.onclick = function () { openRoomPicker(selectEl); };
  selectEl.insertAdjacentElement('afterend', btn);

  function refresh() {
    // 버튼에 지금 고른 매물을 보여 준다.
    var room = findRoom(selectEl.value);
    btn.innerHTML = room
      ? '<span class="rpb-thumb">' + (room.photo ? '<img src="' + room.photo + '" alt="">' : '') + '</span>' +
        '<span class="rpb-text"><strong>' + escapePickerText(room.name) + '</strong><span>다른 매물 고르기</span></span>'
      : '<span class="rpb-text"><strong>매물을 골라 주세요</strong></span>';
  }
  refresh();
  selectEl.addEventListener('change', refresh);
  new MutationObserver(refresh).observe(selectEl, { childList: true }); // 목록이 다시 만들어질 때도 맞춤
}

function escapePickerText(text) {
  return String(text || '이름 없는 매물').replace(/[&<>"]/g, function (c) {
    return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c];
  });
}

function pickerCardHtml(room) {
  // 팝업 안의 매물 카드 하나: 사진, 상태, 이름, 보증금/월세, 방문일
  var status = room.closed ? '<span class="rp-badge is-closed">거래완료</span>'
    : (hasStarRating(room) ? '<span class="rp-badge is-done">평가 완료</span>' : '<span class="rp-badge is-todo">평가 전</span>');
  var date = room.visitDate ? Number(room.visitDate.slice(5, 7)) + '월 ' + Number(room.visitDate.slice(8, 10)) + '일 방문' : '방문일 없음';
  return '<span class="rp-photo">' + (room.photo ? '<img src="' + room.photo + '" alt="">' : '') + status + '</span>' +
    '<span class="rp-body"><strong>' + escapePickerText(room.name) + '</strong>' +
    '<span>' + formatPrice(room).replace('보증금 ', '').replace(' / 월세 ', ' / ') + '</span>' +
    '<span>' + date + '</span></span>';
}

function openRoomPicker(selectEl, opts) {
  // 매물 카드 목록이 있는 레이어 팝업을 연다.
  // opts(선택): { title: 제목, currentId: 표시할 현재 매물, disabledId: 고를 수 없는 매물,
  //              disabledText: 그 매물에 붙일 글, hideClosed: 거래완료 매물은 목록에서 숨기기,
  //              onPick: 골랐을 때 할 일 }
  // opts.onPick이 있으면 select 대신 onPick(id)를 부른다. (매물 비교 등에서 사용)
  opts = opts || {};
  closeRoomPicker();
  var dim = document.createElement('div');
  dim.className = 'room-picker-dim';
  dim.id = 'room-picker-layer';
  dim.innerHTML = '<div class="room-picker" role="dialog" aria-modal="true" aria-label="' + (opts.title || '매물 고르기') + '">' +
    '<div class="room-picker-head"><strong>' + (opts.title || '매물 고르기') + '</strong>' +
    '<button type="button" class="room-picker-close" aria-label="닫기">×</button></div>' +
    '<div class="picker-search">' +
    '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="6.5"/><path d="M16 16l4 4"/></svg>' +
    '<input type="text" class="picker-search-input" placeholder="매물 이름, 주소로 검색" aria-label="매물 검색"></div>' +
    '<div class="room-picker-grid"></div></div>';
  dim.onclick = function (e) {
    if (e.target === dim) {
      closeRoomPicker(); // 바깥 어두운 곳을 누르면 닫기
    }
  };
  document.body.appendChild(dim);
  dim.querySelector('.room-picker-close').onclick = closeRoomPicker;

  var grid = dim.querySelector('.room-picker-grid');
  var searchInput = dim.querySelector('.picker-search-input');
  var rooms = loadRooms();

  function drawCards() {
    // 검색어가 이름, 주소에 들어 있는 매물만 카드로 보여 준다. (indexOf)
    var q = searchInput.value.trim();
    grid.innerHTML = '';
    var shown = rooms.filter(function (room) {
      if (opts.hideClosed && room.closed) {
        return false; // 매물 비교에서는 거래완료 매물을 아예 보여 주지 않는다.
      }
      return !q || [room.name, room.address].join(' ').indexOf(q) !== -1;
    });
    if (!shown.length) {
      grid.innerHTML = '<p class="picker-none">\'' + escapePickerText(q) + '\'에 맞는 매물이 없어요.</p>';
      return;
    }
    shown.forEach(function (room) {
      var card = document.createElement('button');
      var currentId = opts.onPick ? opts.currentId : selectEl.value;
      var disabled = opts.disabledId !== undefined && String(room.id) === String(opts.disabledId);
      card.type = 'button';
      card.className = 'room-picker-card' + (String(room.id) === String(currentId) ? ' is-current' : '') + (disabled ? ' is-disabled' : '');
      card.innerHTML = pickerCardHtml(room) + (disabled ? '<span class="rp-disabled-text">' + (opts.disabledText || '고를 수 없어요') + '</span>' : '');
      if (disabled) {
        // 같은 매물끼리 비교하지 못하게 막는다.
        card.disabled = true;
        card.setAttribute('aria-disabled', 'true');
      }
      card.onclick = function () {
        if (disabled) {
          return;
        }
        closeRoomPicker();
        if (opts.onPick) {
          opts.onPick(room.id);
          return;
        }
        selectEl.value = String(room.id);
        selectEl.dispatchEvent(new Event('change', { bubbles: true }));
      };
      grid.appendChild(card);
    });
  }
  searchInput.addEventListener('input', drawCards);
  drawCards();
  var current = grid.querySelector('.is-current');
  if (current) {
    current.scrollIntoView({ block: 'center' });
  }
  document.addEventListener('keydown', roomPickerEsc);
}

function roomPickerEsc(e) {
  if (e.key === 'Escape') {
    closeRoomPicker();
  }
}

function closeRoomPicker() {
  var dim = document.getElementById('room-picker-layer');
  if (dim) {
    dim.remove();
  }
  document.removeEventListener('keydown', roomPickerEsc);
}

document.addEventListener('DOMContentLoaded', function () {
  // 각 화면이 select 목록을 채운 뒤에 붙도록 한 박자 늦게 실행
  setTimeout(function () {
    setupRoomPicker('checklist-room-select');
    setupRoomPicker('memo-room-select');
  }, 0);
});

/* ---------- 확인 팝업 (예 / 아니오) ----------
   showConfirm('질문', '설명', 예를 눌렀을 때 할 일) 처럼 쓴다. 브라우저 confirm() 대신 사용. */
function showConfirm(title, desc, onYes) {
  closeConfirm();
  var dim = document.createElement('div');
  dim.className = 'modal-dim';
  dim.id = 'confirm-dialog';
  dim.innerHTML = '<div class="modal" role="alertdialog" aria-modal="true" aria-labelledby="confirm-title">' +
    '<h2 class="modal-title" id="confirm-title"></h2>' +
    '<p class="modal-desc"></p>' +
    '<div class="modal-actions">' +
    '<button type="button" class="btn-outline" id="confirm-no">아니오</button>' +
    '<button type="button" class="btn-primary" id="confirm-yes">예</button>' +
    '</div></div>';
  dim.querySelector('.modal-title').textContent = title;
  dim.querySelector('.modal-desc').textContent = desc || '';
  document.body.appendChild(dim);
  document.getElementById('confirm-no').onclick = closeConfirm;
  document.getElementById('confirm-yes').onclick = function () {
    closeConfirm();
    onYes();
  };
  dim.onclick = function (e) {
    if (e.target === dim) {
      closeConfirm();
    }
  };
  document.getElementById('confirm-yes').focus();
}

function closeConfirm() {
  var dim = document.getElementById('confirm-dialog');
  if (dim) {
    dim.remove();
  }
}

/* ---------- 스포트라이트 검색 (맥 Spotlight처럼) ----------
   돋보기 버튼이나 Ctrl+K(맥은 ⌘K)를 누르면 화면이 흐려지고 가운데에 검색창이 뜬다.
   매물 이름, 주소, 특징, 중개사에 검색어가 들어 있는지 indexOf로 찾고,
   ↑ ↓ 로 고르고 Enter(또는 클릭)로 그 매물 상세 화면으로 간다. */
var spotIndex = 0; // 지금 고른 결과 번호

function openSpotlight() {
  if (document.querySelector('.spot-dim')) {
    return;
  }
  var dim = document.createElement('div');
  dim.className = 'spot-dim';
  dim.innerHTML = '<div class="spot" role="dialog" aria-modal="true" aria-label="매물 검색">' +
    '<div class="spot-input-row">' +
    '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="6.5"/><path d="M16 16l4 4"/></svg>' +
    '<input type="text" class="spot-input" placeholder="매물 이름, 주소로 검색" aria-label="검색어">' +
    '<kbd class="spot-esc">esc</kbd></div>' +
    '<div class="spot-results" role="listbox"></div></div>';
  dim.onclick = function (e) {
    if (e.target === dim) {
      closeSpotlight();
    }
  };
  document.body.appendChild(dim);
  document.documentElement.classList.add('spot-open');
  var input = dim.querySelector('.spot-input');
  input.addEventListener('input', function () {
    spotIndex = 0;
    drawSpotResults(input.value.trim());
  });
  dim.querySelector('.spot-esc').onclick = closeSpotlight;
  drawSpotResults('');
  setTimeout(function () { input.focus(); }, 30);
}

function closeSpotlight() {
  var dim = document.querySelector('.spot-dim');
  if (dim) {
    dim.remove();
  }
  document.documentElement.classList.remove('spot-open');
}

function upcomingRoomsForSpot(rooms) {
  // 검색어가 없을 때: 오늘 이후 방문 일정이 가까운 매물 5개
  var d = new Date();
  var today = d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  return rooms.filter(function (r) { return !r.closed && r.visitDate && r.visitDate >= today; })
    .sort(function (a, b) { return a.visitDate.localeCompare(b.visitDate); })
    .slice(0, 5);
}

function drawSpotResults(q) {
  // 검색어로 매물을 찾아 결과 목록을 그린다. 검색어가 없으면 다가오는 방문 5개.
  var box = document.querySelector('.spot-results');
  if (!box) {
    return;
  }
  var rooms = loadRooms();
  var found = q
    ? rooms.filter(function (r) {
        return [r.name, r.address].join(' ').indexOf(q) !== -1;
      })
    : upcomingRoomsForSpot(rooms);

  box.innerHTML = '<div class="spot-section">' + (q ? '매물 ' + found.length + '개' : '다가오는 방문') + '</div>';
  if (!found.length) {
    box.innerHTML += '<p class="spot-none">\'' + escapePickerText(q) + '\'에 맞는 매물이 없어요.</p>';
    return;
  }
  found.forEach(function (room, i) {
    var row = document.createElement('a');
    row.href = 'detail.html?id=' + encodeURIComponent(room.id);
    row.className = 'spot-row' + (i === spotIndex ? ' is-active' : '');
    row.setAttribute('role', 'option');
    var status = room.closed ? '거래완료' : (hasStarRating(room) ? '평가 완료' : '평가 전');
    row.innerHTML = '<span class="spot-thumb">' + (room.photo ? '<img src="' + room.photo + '" alt="">' : '') + '</span>' +
      '<span class="spot-text"><strong>' + escapePickerText(room.name) + '</strong>' +
      '<span>' + escapePickerText(room.address || '') + '</span></span>' +
      '<span class="spot-meta">' + status + '</span>';
    row.onmouseenter = function () {
      spotIndex = i;
      markSpotActive();
    };
    box.appendChild(row);
  });
}

function markSpotActive() {
  document.querySelectorAll('.spot-row').forEach(function (row, i) {
    row.classList.toggle('is-active', i === spotIndex);
    if (i === spotIndex) {
      row.scrollIntoView({ block: 'nearest' });
    }
  });
}

document.addEventListener('keydown', function (e) {
  // Ctrl+K / ⌘K: 검색 열기, esc: 닫기, ↑↓: 고르기, Enter: 열기
  if ((e.ctrlKey || e.metaKey) && (e.key === 'k' || e.key === 'K')) {
    e.preventDefault();
    if (document.querySelector('.spot-dim')) {
      closeSpotlight();
    } else {
      openSpotlight();
    }
    return;
  }
  if (!document.querySelector('.spot-dim')) {
    return;
  }
  var rows = document.querySelectorAll('.spot-row');
  if (e.key === 'Escape') {
    closeSpotlight();
  } else if (e.key === 'ArrowDown' && rows.length) {
    e.preventDefault();
    spotIndex = (spotIndex + 1) % rows.length;
    markSpotActive();
  } else if (e.key === 'ArrowUp' && rows.length) {
    e.preventDefault();
    spotIndex = (spotIndex - 1 + rows.length) % rows.length;
    markSpotActive();
  } else if (e.key === 'Enter' && rows[spotIndex]) {
    e.preventDefault();
    window.location.href = rows[spotIndex].getAttribute('href');
  }
});

document.addEventListener('DOMContentLoaded', function () {
  // 맥에서는 단축키 표시를 ⌘K로
  if (/Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent)) {
    document.querySelectorAll('.spot-trigger-key').forEach(function (k) { k.textContent = '⌘K'; });
  }
});

/* ---------- 화면 모드: 시스템 / 낮 / 밤 ----------
   localStorage 'theme' 에 'system' | 'light' | 'dark' 저장.
   시스템이면 기기 설정(prefers-color-scheme)을 따르고, 기기 설정이 바뀌면 바로 따라간다. */
function getTheme() {
  try {
    return localStorage.getItem('theme') || 'system';
  } catch (e) {
    return 'system';
  }
}

function applyTheme() {
  var mode = getTheme();
  var systemDark = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
  var dark = mode === 'dark' || (mode === 'system' && systemDark);
  document.documentElement.classList.toggle('dark', dark);
  swapAppIcon(dark);
  document.querySelectorAll('.theme-option').forEach(function (btn) {
    var on = btn.getAttribute('data-theme') === mode;
    btn.classList.toggle('is-selected', on);
    btn.setAttribute('aria-checked', on ? 'true' : 'false');
  });
}

function swapAppIcon(dark) {
  // 다크모드면 어두운 바탕용 아이콘(icon-dark.svg)으로 바꾼다. 로고, 탭 아이콘(favicon) 모두.
  var from = dark ? 'img/icon.svg' : 'img/icon-dark.svg';
  var to = dark ? 'img/icon-dark.svg' : 'img/icon.svg';
  document.querySelectorAll('img[src="' + from + '"]').forEach(function (img) {
    img.setAttribute('src', to);
  });
  var fav = document.querySelector('link[rel="icon"]');
  if (fav) {
    fav.setAttribute('href', to);
  }
}

function setTheme(mode) {
  // 설정의 시스템 / 낮 / 밤 버튼
  try {
    localStorage.setItem('theme', mode);
  } catch (e) {
    // 저장 실패 시 이번 화면에서만 적용
  }
  applyTheme();
}

/* ---------- 컬러 팔레트 ----------
   설정에서 고른 팔레트를 html의 data-palette 속성으로 붙인다.
   실제 색은 css/style.css 맨 아래의 [data-palette="..."] 에서 바뀐다. */
var PALETTES = ['greige', 'intercom'];

function getPalette() {
  try {
    var p = localStorage.getItem('palette');
    return PALETTES.indexOf(p) !== -1 ? p : 'greige';
  } catch (e) {
    return 'greige';
  }
}

function applyPalette() {
  var p = getPalette();
  if (p === 'greige') {
    document.documentElement.removeAttribute('data-palette'); // 기본은 속성 없이
  } else {
    document.documentElement.setAttribute('data-palette', p);
  }
  document.querySelectorAll('.palette-option').forEach(function (btn) {
    var on = btn.getAttribute('data-palette') === p;
    btn.classList.toggle('is-selected', on);
    btn.setAttribute('aria-checked', on ? 'true' : 'false');
  });
}

function setPalette(p) {
  // 설정의 팔레트 버튼
  try {
    localStorage.setItem('palette', p);
  } catch (e) {
    // 저장 실패 시 이번 화면에서만 적용
  }
  applyPalette();
}

document.addEventListener('DOMContentLoaded', applyPalette);
window.addEventListener('storage', function (e) {
  if (e.key === 'palette') {
    applyPalette(); // 다른 창(모바일 미리보기 등)에서 바꿔도 같이 바뀌게
  }
});

if (window.matchMedia) {
  var themeQuery = window.matchMedia('(prefers-color-scheme: dark)');
  var onSystemThemeChange = function () {
    if (getTheme() === 'system') {
      applyTheme();
    }
  };
  if (themeQuery.addEventListener) {
    themeQuery.addEventListener('change', onSystemThemeChange);
  } else if (themeQuery.addListener) {
    themeQuery.addListener(onSystemThemeChange);
  }
}
document.addEventListener('DOMContentLoaded', applyTheme);
// 다른 탭(또는 모바일 화면 테스트)에서 바꾼 화면 모드도 따라가기
window.addEventListener('storage', function (e) {
  if (e.key === 'theme') {
    applyTheme();
  }
});


/* =========================================================
   관리자 설정 창 (모든 화면 공통)
   단축키: Shift + Alt + D  (맥: Shift + Option + D)
   - 화면 모드, 컬러 팔레트, 모바일 화면 테스트, 처음 예시로 되돌리기
   - 메뉴 어디에도 버튼이 없어서 단축키를 아는 사람만 열 수 있다.
   ========================================================= */
var DEV_ICONS = {
  system: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="4.5" width="18" height="12" rx="2"/><path d="M8 20h8M12 16.5V20"/></svg>',
  light: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2.5v2M12 19.5v2M4.6 4.6l1.4 1.4M18 18l1.4 1.4M2.5 12h2M19.5 12h2M4.6 19.4 6 18M18 6l1.4-1.4"/></svg>',
  dark: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z"/></svg>'
};

function openDevPanel() {
  closeDevPanel();
  var dim = document.createElement('div');
  dim.className = 'room-picker-dim dev-panel-dim';
  dim.id = 'dev-panel';
  var inPreview = false;
  try {
    inPreview = window.parent !== window && Boolean(window.parent.document.getElementById('app-frame'));
  } catch (e) {
    inPreview = false;
  }
  dim.innerHTML = '<div class="room-picker dev-panel" role="dialog" aria-modal="true" aria-label="관리자 설정">' +
    '<div class="room-picker-head"><strong>관리자 설정</strong>' +
    '<button type="button" class="room-picker-close" aria-label="닫기" onclick="closeDevPanel()">×</button></div>' +
    '<p class="dev-sub-title">화면 모드</p>' +
    '<div class="theme-options" role="radiogroup" aria-label="화면 모드">' +
    '<button type="button" class="theme-option" data-theme="system" role="radio" onclick="setTheme(\'system\')">' + DEV_ICONS.system + '<span>시스템</span></button>' +
    '<button type="button" class="theme-option" data-theme="light" role="radio" onclick="setTheme(\'light\')">' + DEV_ICONS.light + '<span>낮</span></button>' +
    '<button type="button" class="theme-option" data-theme="dark" role="radio" onclick="setTheme(\'dark\')">' + DEV_ICONS.dark + '<span>밤</span></button>' +
    '</div>' +
    '<p class="dev-sub-title">컬러 팔레트</p>' +
    '<div class="palette-options" role="radiogroup" aria-label="컬러 팔레트">' +
    '<button type="button" class="palette-option" data-palette="greige" role="radio" onclick="setPalette(\'greige\')"><span class="palette-dots"><i style="background:#F3F1EE"></i><i style="background:#6A5A4E"></i><i style="background:#C27B55"></i></span><strong>웜 그레이지</strong><span>기본 · 눈이 편안한 톤</span></button>' +
    '<button type="button" class="palette-option" data-palette="intercom" role="radio" onclick="setPalette(\'intercom\')"><span class="palette-dots"><i style="background:#F5F1EC"></i><i style="background:#111111"></i><i style="background:#B4472A"></i></span><strong>크림 테라코타</strong><span>선명한 벽돌색</span></button>' +
    '</div>' +
    '<p class="dev-sub-title">기타</p>' +
    '<div class="dev-links">' +
    (inPreview ? '' : '<a href="mobile-preview.html" class="btn-outline dev-link">모바일 화면 테스트</a>') +
    '<button type="button" class="btn-outline dev-link" onclick="devResetSample()">처음 예시로 되돌리기</button>' +
    '</div>' +
    '<p class="dev-hint">Shift + Alt(Option) + D 로 열고, Esc로 닫아요.</p>' +
    '</div>';
  dim.onclick = function (e) {
    if (e.target === dim) {
      closeDevPanel();
    }
  };
  document.body.appendChild(dim);
  applyTheme();
  applyPalette();
}


/* ---------- 매물 비교 (2개) ----------
   상세 화면의 '다른 매물과 비교' 버튼으로 연다.
   매물은 다른 화면과 같은 '매물 고르기' 팝업으로 고르고, 같은 매물끼리는 고를 수 없다.
   더 좋은 쪽 값은 초록색으로 표시한다. */
var compareIds = [null, null];

function loadScoreThen(next) {
  // score.js가 없는 화면이면 먼저 불러온 뒤 next를 실행한다.
  if (typeof calcScoreParts === 'function') {
    next();
    return;
  }
  var sc = document.createElement('script');
  sc.src = 'js/score.js';
  sc.onload = next;
  document.body.appendChild(sc);
}

function startCompareWith(baseId) {
  // 상세 화면: 지금 매물(baseId)과 비교할 매물을 고르는 팝업부터 띄운다.
  if (loadRooms().length < 2) {
    showToast('비교하려면 매물이 2개 이상 있어야 해요.');
    return;
  }
  openRoomPicker(null, {
    title: '비교할 매물 고르기',
    disabledId: baseId,
    disabledText: '지금 보는 매물',
    hideClosed: true,
    onPick: function (id) {
      openCompare(baseId, id);
    }
  });
}

function openCompare(idA, idB) {
  loadScoreThen(function () {
    if (!findRoom(idA) || !findRoom(idB) || String(idA) === String(idB)) {
      return;
    }
    compareIds = [idA, idB];
    closeCompare();
    var dim = document.createElement('div');
    dim.className = 'room-picker-dim';
    dim.id = 'compare-panel';
    dim.innerHTML = '<div class="room-picker compare-panel" role="dialog" aria-modal="true" aria-label="매물 비교">' +
      '<div class="room-picker-head"><strong>매물 비교</strong>' +
      '<button type="button" class="room-picker-close" aria-label="닫기" onclick="closeCompare()">×</button></div>' +
      '<div class="compare-body" id="compare-body"></div>' +
      '</div>';
    dim.onclick = function (e) {
      if (e.target === dim) { closeCompare(); }
    };
    document.body.appendChild(dim);
    document.addEventListener('keydown', compareEsc);
    drawCompare();
  });
}

function compareEsc(e) {
  // 위에 매물 고르기 팝업이 떠 있으면 그것만 닫히게 둔다.
  if (e.key === 'Escape' && !document.getElementById('room-picker-layer')) {
    closeCompare();
  }
}

function closeCompare() {
  var el = document.getElementById('compare-panel');
  if (el) { el.remove(); }
  document.removeEventListener('keydown', compareEsc);
}

function changeCompare(slot) {
  // 한쪽 매물 바꾸기: 반대쪽 매물은 고를 수 없게 막는다.
  var other = slot === 0 ? 1 : 0;
  openRoomPicker(null, {
    title: '비교할 매물 고르기',
    currentId: compareIds[slot],
    disabledId: compareIds[other],
    disabledText: '비교 중인 매물',
    hideClosed: true,
    onPick: function (id) {
      compareIds[slot] = id;
      drawCompare();
    }
  });
}

function compareStarAvg(room) {
  // 별점 평균 (0이면 아직 평가 안 함)
  var vals = Object.keys(room.stars || {}).map(function (k) { return Number(room.stars[k]) || 0; }).filter(function (v) { return v > 0; });
  if (!vals.length) { return 0; }
  return vals.reduce(function (a, b) { return a + b; }, 0) / vals.length;
}

function drawCompare() {
  // 점수와 순위는 홈, 상세와 똑같이 거래완료를 뺀 매물끼리 계산한다.
  var rooms = loadRooms().filter(function (r) { return !r.closed; });
  var pair = [findRoom(compareIds[0]), findRoom(compareIds[1])];
  var body = document.getElementById('compare-body');
  if (!body || !pair[0] || !pair[1]) { return; }

  // 위쪽: 매물 사진 + 바꾸기
  var head = '<div class="compare-heads">' + pair.map(function (room, slot) {
    var dark = document.documentElement.classList.contains('dark');
    var photo = (room.photos && room.photos[0]) || room.photo;
    var img = photo
      ? '<img src="' + photo + '" alt="">'
      : '<img src="img/icon-mark' + (dark ? '-dark' : '') + '.svg" alt="" class="compare-noimg">';
    var rank = getRoomRank(room, rooms);
    // 상세 보기는 사진 오른쪽 위 작은 버튼으로
    return '<div class="compare-head">' +
      '<div class="compare-photo">' + img + (rank ? '<span class="compare-rank">' + rank + '위</span>' : '') +
      '<a class="compare-link" href="detail.html?id=' + room.id + '" aria-label="' + escapePickerText(room.name) + ' 상세 보기">상세<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="9 18 15 12 9 6"/></svg></a></div>' +
      '<button type="button" class="compare-change" onclick="changeCompare(' + slot + ')">' +
      '<strong>' + escapePickerText(room.name) + '</strong><span>바꾸기</span></button>' +
      '</div>';
  }).join('') + '<span class="compare-vs" aria-hidden="true">VS</span></div>';

  // 아래쪽: 항목별 비교. better: 'low'면 낮을수록, 'high'면 높을수록 좋음
  // zeroOk: 값이 0(평가 전)이어도 0점으로 보고 비교한다. (종합점수, 별점)
  function scoreOf(r) { return !r.closed && isRoomEvaluated(r) ? calcScoreParts(r, rooms).total : 0; }
  var rows = [
    { label: '종합점수', val: scoreOf, show: function (v, r) { return r.closed ? '거래완료' : (isRoomEvaluated(r) ? v + '점' : '평가 전'); }, better: 'high', zeroOk: true },
    { label: '보증금 / 월세', val: function (r) { return monthlyCost(r); }, show: function (v, r) { return isJeonse(r) ? '전세 ' + formatManwon(r.deposit) : formatManwon(r.deposit) + ' / ' + (Number(r.rent) || 0); }, better: 'low' },
    { label: '한 달 비용', val: function (r) { return Math.round(monthlyCost(r)); }, show: function (v) { return '약 ' + v + '만원'; }, better: 'low' },
    { label: '면적', val: function (r) { return Number(r.area) || 0; }, show: function (v) { return v ? v + '㎡ (' + (v / 3.3058).toFixed(1) + '평)' : '-'; }, better: 'high' },
    { label: '거리', val: function (r) { return Number(r.time) || 0; }, show: function (v) { return v ? '도보 ' + v + '분' : '-'; }, better: 'low' },
    { label: '층', val: function (r) { return Number(r.floor) || 0; }, show: function (v, r) { return v ? v + '층' + (r.totalFloor ? ' / ' + r.totalFloor + '층' : '') : '-'; } },
    { label: '별점 평균', val: compareStarAvg, show: function (v) { return v ? '★ ' + v.toFixed(1) : '평가 전'; }, better: 'high', zeroOk: true }
  ];
  var wins = [0, 0]; // 앞선 항목 수
  var table = '<div class="compare-table">' + rows.map(function (row) {
    var v = [row.val(pair[0]), row.val(pair[1])];
    var win = -1; // 더 좋은 쪽 (0, 1), 같거나 비교 안 하면 -1
    var hasBoth = row.zeroOk || (v[0] !== 0 && v[1] !== 0); // 0을 '값 없음'으로 볼지
    if (row.better && hasBoth && v[0] !== v[1]) {
      if (row.better === 'low') { win = v[0] < v[1] ? 0 : 1; } else { win = v[0] > v[1] ? 0 : 1; }
      wins[win] += 1;
    }
    function cell(i) {
      return '<span class="compare-val' + (win === i ? ' is-better' : '') + '">' + row.show(v[i], pair[i]) + '</span>';
    }
    return '<div class="compare-row">' + cell(0) + '<span class="compare-label">' + row.label + '</span>' + cell(1) + '</div>';
  }).join('') + '</div>';
  // 위쪽 요약: 각 매물이 몇 개 항목에서 앞서는지
  var tally = '<div class="compare-tally">' +
    '<span class="' + (wins[0] > wins[1] ? 'is-lead' : '') + '"><b>' + wins[0] + '</b>개 항목 우세</span>' +
    '<span class="compare-tally-mid">VS</span>' +
    '<span class="' + (wins[1] > wins[0] ? 'is-lead' : '') + '"><b>' + wins[1] + '</b>개 항목 우세</span></div>';
  table = tally + table +
    '<a class="btn-primary compare-all-btn" href="compare.html">전체 매물 비교 보기</a>';

  body.innerHTML = head + table;
}

function closeDevPanel() {
  var el = document.getElementById('dev-panel');
  if (el) {
    el.remove();
  }
}

function devResetSample() {
  // 처음 예시 매물로 되돌리고 화면을 새로 그린다.
  closeDevPanel();
  showConfirm('처음 예시로 되돌릴까요?', '지금 매물, 가중치, 직접 추가한 체크 항목을 지우고 처음 예시 매물로 되돌려요.', function () {
    resetData('sample');
    location.reload();
  });
}

document.addEventListener('keydown', function (e) {
  // Shift + Alt + D: 맥에서는 Option 때문에 e.key가 다른 글자가 되므로 e.code로 확인
  if (e.shiftKey && e.altKey && e.code === 'KeyD') {
    e.preventDefault();
    if (document.getElementById('dev-panel')) {
      closeDevPanel();
    } else {
      openDevPanel();
    }
  } else if (e.key === 'Escape') {
    closeDevPanel();
  }
});

// 숫자 칸에 커서가 있을 때 마우스 휠을 굴리면 값이 몰래 바뀌는 것 막기
document.addEventListener('wheel', function (e) {
  if (document.activeElement && document.activeElement.type === 'number' && e.target === document.activeElement) {
    document.activeElement.blur();
  }
}, { passive: true });


/* =========================================================
   매물 정보 간단히 보기 (체크리스트, 메모와 별점 화면)
   위쪽 '매물 정보' 버튼 → 사진, 가격, 기본 정보 요약 팝업 → '상세 보기'로 이동
   ========================================================= */
function getContextRoomId() {
  if (typeof memoState !== 'undefined' && memoState.roomId) {
    return memoState.roomId;
  }
  if (typeof checklistState !== 'undefined' && checklistState.roomId) {
    return checklistState.roomId;
  }
  return new URLSearchParams(window.location.search).get('id');
}

function openRoomInfo() {
  var room = findRoom(getContextRoomId());
  if (!room) {
    showToast('매물을 먼저 골라 주세요.');
    return;
  }
  closeRoomInfo();
  var area = room.area ? room.area + '㎡ (약 ' + (room.area / 3.3058).toFixed(1) + '평)' : '';
  var floor = room.floor ? room.floor + '층' + (room.totalFloor ? ' / 전체 ' + room.totalFloor + '층' : '') : '';
  var rooms = [room.rooms ? '방 ' + room.rooms : '', room.baths ? '욕실 ' + room.baths : ''].filter(Boolean).join(', ');
  var visit = room.visitDate ? room.visitDate + (room.visitTime ? ' ' + formatVisitTime(room.visitTime) : '') : '';
  var rows = [
    ['가격', formatPrice(room) + (room.fee ? ' · 관리비 ' + room.fee : '')],
    ['면적', area],
    ['층수', floor],
    ['방 구성', rooms],
    ['이동 시간', room.time ? room.time + '분' : ''],
    ['방문 일시', visit],
    ['중개사', [room.agent, room.phone].filter(Boolean).join(' · ')],
    ['특징', room.feature || '']
  ].filter(function (r) { return r[1]; });

  var dim = document.createElement('div');
  dim.className = 'room-picker-dim';
  dim.id = 'room-info';
  dim.innerHTML = '<div class="room-picker room-info" role="dialog" aria-modal="true" aria-label="매물 정보">' +
    '<div class="room-picker-head"><strong></strong>' +
    '<button type="button" class="room-picker-close" aria-label="닫기" onclick="closeRoomInfo()">×</button></div>' +
    (room.photo ? '<img class="room-info-photo" src="' + room.photo + '" alt="">' : '') +
    '<dl class="room-info-list"></dl>' +
    '<a class="btn-primary room-info-go" href="detail.html?id=' + encodeURIComponent(room.id) + '">상세 보기</a>' +
    '</div>';
  dim.querySelector('.room-picker-head strong').textContent = room.name || '이름 없는 매물';
  var list = dim.querySelector('.room-info-list');
  rows.forEach(function (r) {
    var dt = document.createElement('dt');
    dt.textContent = r[0];
    var dd = document.createElement('dd');
    dd.textContent = r[1];
    list.appendChild(dt);
    list.appendChild(dd);
  });
  dim.onclick = function (e) {
    if (e.target === dim) {
      closeRoomInfo();
    }
  };
  document.body.appendChild(dim);
}

function closeRoomInfo() {
  var el = document.getElementById('room-info');
  if (el) {
    el.remove();
  }
}

document.addEventListener('keydown', function (e) {
  if (e.key === 'Escape') {
    closeRoomInfo();
  }
});
