/**
 * 매물 등록 및 수정 화면 (RegisterView)
 * - 사진 업로드(최대 5장 자동 리사이징·순서 변경), 거래 형태(월세/전세),
 *   방 정보, 방문 일정, 추가 메모 입력 및 필수값 검증을 처리합니다.
 */
import React, { useEffect, useRef, useState } from 'react';
import { FEE_ITEMS } from '../data/defaults';
import { useApp } from '../context/AppContext';
import type { DealType } from '../types/room';
import { formatPhone } from '../utils/storage';

const MAX_PHOTOS = 5;

// localStorage 저장 용량을 절약하기 위해 업로드 이미지를 최대 720px JPEG(품질 0.7)로 압축
function resizePhoto(file: File): Promise<string> {
  return new Promise((resolve) => {
    const reader = new FileReader();
    reader.onload = (event) => {
      const result = event.target?.result ? String(event.target.result) : '';
      if (!result) {
        resolve('');
        return;
      }
      const img = new Image();
      img.onload = () => {
        const maxSide = 720;
        let { width, height } = img;
        if (width > maxSide || height > maxSide) {
          if (width >= height) {
            height = Math.round((height * maxSide) / width);
            width = maxSide;
          } else {
            width = Math.round((width * maxSide) / height);
            height = maxSide;
          }
        }
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.drawImage(img, 0, 0, width, height);
          resolve(canvas.toDataURL('image/jpeg', 0.7));
        } else {
          resolve(result);
        }
      };
      img.onerror = () => resolve('');
      img.src = result;
    };
    reader.readAsDataURL(file);
  });
}

export function RegisterView() {
  const {
    route,
    findRoom,
    addRoom,
    updateRoom,
    deleteRoom,
    navigate,
    showToast,
    showConfirm,
    visitDraft,
    setVisitDraft,
  } = useApp();

  const editingRoom = route.id ? findRoom(route.id) : undefined;
  const isEdit = Boolean(editingRoom);

  const [name, setName] = useState('');
  const [address, setAddress] = useState('');
  const [visitDate, setVisitDate] = useState('');
  const [visitTime, setVisitTime] = useState('');
  const [dealType, setDealType] = useState<DealType>('월세');
  const [deposit, setDeposit] = useState('');
  const [rent, setRent] = useState('');
  const [fee, setFee] = useState('');
  const [feeItems, setFeeItems] = useState<string[]>([]);
  const [area, setArea] = useState('');
  const [time, setTime] = useState('');
  const [roomsCount, setRoomsCount] = useState('');
  const [bathsCount, setBathsCount] = useState('');
  const [floor, setFloor] = useState('');
  const [totalFloor, setTotalFloor] = useState('');
  const [age, setAge] = useState('');
  const [direction, setDirection] = useState('미확인');
  const [pet, setPet] = useState('미확인');
  const [parking, setParking] = useState('미확인');
  const [moveIn, setMoveIn] = useState('');
  const [moveNow, setMoveNow] = useState(false);
  const [moveNego, setMoveNego] = useState(false);
  const [agent, setAgent] = useState('');
  const [phone, setPhone] = useState('');
  const [safety, setSafety] = useState('');
  const [feature, setFeature] = useState('');
  const [etc, setEtc] = useState('');
  const [photos, setPhotos] = useState<string[]>([]);
  const [invalidIds, setInvalidIds] = useState<Record<string, boolean>>({});

  // 하단 썸네일 스트립 길게 눌러 순서 바꾸기(드래그 앤 드롭) 상태
  const [dragFrom, setDragFrom] = useState(-1);
  const [dragTo, setDragTo] = useState(-1);
  const pressTimerRef = useRef<number | null>(null);
  const trackRef = useRef<HTMLDivElement>(null);

  // 수정 모드이면 기존 매물 값을 폼에 채우고, 새 등록이면 캘린더에서 넘어온 방문 일정 초안을 반영
  useEffect(() => {
    if (editingRoom) {
      setName(editingRoom.name || '');
      setAddress(editingRoom.address || '');
      setVisitDate(editingRoom.visitDate || '');
      setVisitTime(editingRoom.visitTime || '');
      setDealType(editingRoom.dealType === '전세' ? '전세' : '월세');
      setDeposit(editingRoom.deposit !== undefined ? String(editingRoom.deposit) : '');
      setRent(editingRoom.rent !== undefined ? String(editingRoom.rent) : '');
      setFee(editingRoom.fee !== undefined ? String(editingRoom.fee) : '');
      setFeeItems(Array.isArray(editingRoom.feeItems) ? [...editingRoom.feeItems] : []);
      setArea(editingRoom.area !== undefined ? String(editingRoom.area) : '');
      setTime(editingRoom.time !== undefined ? String(editingRoom.time) : '');
      setRoomsCount(editingRoom.rooms ? String(editingRoom.rooms) : '');
      setBathsCount(editingRoom.baths ? String(editingRoom.baths) : '');
      setFloor(editingRoom.floor ? String(editingRoom.floor) : '');
      setTotalFloor(editingRoom.totalFloor ? String(editingRoom.totalFloor) : '');
      setAge(editingRoom.age ? String(editingRoom.age) : '');
      setDirection(editingRoom.direction || '미확인');
      setPet(editingRoom.pet || '미확인');
      setParking(editingRoom.parking || '미확인');
      setMoveIn(editingRoom.moveIn || '');
      setMoveNow(Boolean(editingRoom.moveNow));
      setMoveNego(Boolean(editingRoom.moveNego));
      setAgent(editingRoom.agent || '');
      setPhone(editingRoom.phone || '');
      setSafety(editingRoom.safety || '');
      setFeature(editingRoom.feature || '');
      setEtc(editingRoom.etc || '');
      setPhotos(
        Array.isArray(editingRoom.photos)
          ? [...editingRoom.photos]
          : editingRoom.photo
            ? [editingRoom.photo]
            : [],
      );
    } else {
      setName('');
      setAddress('');
      setVisitDate(visitDraft?.visitDate || '');
      setVisitTime(visitDraft?.visitTime || '');
      if (visitDraft) {
        setVisitDraft(null);
      }
      setDealType('월세');
      setDeposit('');
      setRent('');
      setFee('');
      setFeeItems([]);
      setArea('');
      setTime('');
      setRoomsCount('');
      setBathsCount('');
      setFloor('');
      setTotalFloor('');
      setAge('');
      setDirection('미확인');
      setPet('미확인');
      setParking('미확인');
      setMoveIn('');
      setMoveNow(false);
      setMoveNego(false);
      setAgent('');
      setPhone('');
      setSafety('');
      setFeature('');
      setEtc('');
      setPhotos([]);
    }
    setInvalidIds({});
  }, [editingRoom]);

  useEffect(() => {
    const onMove = (e: PointerEvent) => {
      if (dragFrom < 0) return;
      const el = document.elementFromPoint(e.clientX, e.clientY);
      if (el && el.classList.contains('photo-strip-item')) {
        const idx = Number(el.getAttribute('data-index'));
        if (!Number.isNaN(idx)) setDragTo(idx);
      }
    };
    const onUp = () => {
      if (pressTimerRef.current) {
        window.clearTimeout(pressTimerRef.current);
        pressTimerRef.current = null;
      }
      if (dragFrom < 0) return;
      const from = dragFrom;
      const to = dragTo;
      setDragFrom(-1);
      setDragTo(-1);
      if (from !== to && to >= 0) {
        setPhotos((prev) => {
          const next = [...prev];
          const [moved] = next.splice(from, 1);
          next.splice(to, 0, moved);
          return next;
        });
      }
    };
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onUp);
    return () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onUp);
    };
  }, [dragFrom, dragTo]);

  const handlePhotoFiles = async (fileList: FileList | null) => {
    if (!fileList || !fileList.length) return;
    let list = Array.from(fileList);
    const remaining = MAX_PHOTOS - photos.length;
    if (remaining <= 0) {
      showToast(`사진은 최대 ${MAX_PHOTOS}장까지 올릴 수 있어요.`);
      return;
    }
    if (list.length > remaining) {
      showToast(`사진은 최대 ${MAX_PHOTOS}장까지라서 ${remaining}장만 추가했어요.`);
      list = list.slice(0, remaining);
    }
    const resized = await Promise.all(list.map(resizePhoto));
    const valid = resized.filter(Boolean);
    if (valid.length) {
      setPhotos((prev) => [...prev, ...valid]);
    }
  };

  const movePhoto = (index: number, step: number) => {
    const to = index + step;
    if (to < 0 || to >= photos.length) return;
    setPhotos((prev) => {
      const next = [...prev];
      const [moved] = next.splice(index, 1);
      next.splice(to, 0, moved);
      return next;
    });
    window.setTimeout(() => {
      const track = trackRef.current;
      const child = track?.children[to] as HTMLElement | undefined;
      if (track && child) {
        track.scrollLeft = child.offsetLeft - track.offsetLeft;
      }
    }, 0);
  };

  const toggleFeeItem = (item: string) => {
    setFeeItems((prev) =>
      prev.includes(item) ? prev.filter((x) => x !== item) : [...prev, item],
    );
  };

  // 필수 항목(매물 이름, 보증금, 월세(전세 제외), 전용면적, 이동 시간) 비어있는지 검사
  const checkRequired = (): boolean => {
    const required: { id: string; label: string; value: string }[] = [
      { id: 'room-name', label: '매물 이름', value: name },
      { id: 'room-deposit', label: '보증금(전세금)', value: deposit },
      ...(dealType === '전세' ? [] : [{ id: 'room-rent', label: '월세', value: rent }]),
      { id: 'room-area', label: '전용면적', value: area },
      { id: 'room-time', label: '이동 시간', value: time },
    ];
    const nextInvalid: Record<string, boolean> = {};
    const missing: { id: string; label: string }[] = [];
    required.forEach((f) => {
      if (f.value.trim() === '') {
        nextInvalid[f.id] = true;
        missing.push(f);
      }
    });
    setInvalidIds(nextInvalid);
    if (missing.length) {
      showToast(`필수 항목을 입력해 주세요: ${missing.map((m) => m.label).join(', ')}`);
      const firstEl = document.getElementById(missing[0].id);
      if (firstEl) {
        firstEl.scrollIntoView({ behavior: 'smooth', block: 'center' });
        firstEl.focus({ preventScroll: true });
      }
      return false;
    }
    return true;
  };

  const buildPayload = () => ({
    name: name.trim(),
    address: address.trim(),
    visitDate: visitDate.trim(),
    visitTime: visitTime.trim(),
    dealType,
    deposit: Number(deposit) || 0,
    rent: dealType === '전세' ? 0 : Number(rent) || 0,
    fee: Number(fee) || 0,
    feeItems: [...feeItems],
    area: Number(area) || 0,
    time: Number(time) || 0,
    rooms: Number(roomsCount) || 0,
    baths: Number(bathsCount) || 0,
    floor: Number(floor) || 0,
    totalFloor: Number(totalFloor) || 0,
    age: Number(age) || 0,
    direction,
    pet,
    parking,
    moveIn: moveNow ? '' : moveIn.trim(),
    moveNow,
    moveNego,
    agent: agent.trim(),
    phone: formatPhone(phone.trim()),
    safety: safety.trim(),
    feature: feature.trim(),
    etc: etc.trim(),
    photos: [...photos],
    photo: photos[0] || '',
  });

  const handleSubmit = () => {
    if (!checkRequired()) return;
    const payload = buildPayload();
    if (isEdit && editingRoom) {
      if (updateRoom(editingRoom.id, payload)) {
        navigate('detail', editingRoom.id);
      }
    } else {
      const created = addRoom(payload);
      if (created) {
        navigate('detail', created.id);
      }
    }
  };

  const handleContinueEditTo = (target: 'checklist' | 'memo') => {
    if (!editingRoom) return;
    const targetName = target === 'checklist' ? '현장 체크리스트' : '별점·메모';
    showConfirm({
      title: '저장하고 넘어가시겠습니까?',
      desc: `수정한 내용을 저장하고 ${targetName} 화면으로 이동해요.`,
      onConfirm: () => {
        if (!checkRequired()) return;
        if (updateRoom(editingRoom.id, buildPayload())) {
          navigate(target, editingRoom.id);
        }
      },
    });
  };

  const handleDelete = () => {
    if (!editingRoom) return;
    showConfirm({
      title: '이 매물을 삭제할까요?',
      desc: `'${editingRoom.name}' 매물과 체크리스트, 별점·메모가 함께 지워져요.`,
      warn: '삭제한 매물은 되돌릴 수 없어요.',
      confirmLabel: '삭제',
      danger: true,
      onConfirm: () => {
        deleteRoom(editingRoom.id);
        showToast('매물을 삭제했어요.');
        navigate('home');
      },
    });
  };

  return (
    <>
      <div className="form-section">
        {/* 1. 사진 */}
        <div className="form-card">
          <h2 className="form-group-title">
            사진 <span className="photo-count" id="photo-count">{photos.length} / {MAX_PHOTOS}장</span>
          </h2>
          <label className="photo-upload-box">
            <input
              type="file"
              accept="image/*"
              multiple
              onChange={(e) => {
                handlePhotoFiles(e.target.files);
                e.currentTarget.value = '';
              }}
            />
            <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <rect x="3" y="5" width="18" height="14" rx="2.5" />
              <circle cx="8.5" cy="10.5" r="1.5" />
              <path d="m21 15-4.5-4.5L7 19" />
            </svg>
            <span className="photo-upload-text">사진 추가하기</span>
          </label>

          {photos.length > 0 && (
            <div className="photo-gallery" id="photo-gallery">
              <div className="photo-track" ref={trackRef}>
                {photos.map((url, index) => (
                  <div
                    key={`${index}-${url.slice(-16)}`}
                    className={`photo-slide${index === 0 ? ' is-thumb' : ''}`}
                  >
                    <img
                      src={url}
                      alt={`${index + 1}번째 사진${index === 0 ? ' (대표)' : ''}`}
                      referrerPolicy="no-referrer"
                    />
                    {index === 0 && <span className="photo-thumb-badge">대표</span>}
                    <button
                      type="button"
                      className="photo-remove"
                      aria-label={`${index + 1}번째 사진 삭제`}
                      onClick={() => setPhotos((prev) => prev.filter((_, i) => i !== index))}
                    >
                      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" aria-hidden="true">
                        <path d="M6 6l12 12M18 6L6 18" />
                      </svg>
                    </button>
                    {photos.length > 1 && (
                      <div className="photo-move">
                        <button
                          type="button"
                          aria-label={`${index + 1}번째 사진 앞으로`}
                          disabled={index === 0}
                          onClick={() => movePhoto(index, -1)}
                        >
                          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                            <polyline points="15 18 9 12 15 6" />
                          </svg>
                        </button>
                        <span>순서</span>
                        <button
                          type="button"
                          aria-label={`${index + 1}번째 사진 뒤로`}
                          disabled={index === photos.length - 1}
                          onClick={() => movePhoto(index, 1)}
                        >
                          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                            <polyline points="9 18 15 12 9 6" />
                          </svg>
                        </button>
                      </div>
                    )}
                    <span className="photo-pos">
                      {index + 1} / {photos.length}
                    </span>
                  </div>
                ))}
              </div>

              <div className="photo-strip">
                {photos.map((url, i) => (
                  <img
                    key={`thumb-${i}`}
                    src={url}
                    alt=""
                    draggable={false}
                    data-index={i}
                    className={`photo-strip-item${i === dragFrom ? ' is-picked' : ''}${
                      i === dragTo && i !== dragFrom ? ' is-target' : ''
                    }`}
                    onPointerDown={() => {
                      if (pressTimerRef.current) window.clearTimeout(pressTimerRef.current);
                      pressTimerRef.current = window.setTimeout(() => {
                        setDragFrom(i);
                        setDragTo(i);
                        if (navigator.vibrate) navigator.vibrate(30);
                      }, 400);
                    }}
                    onClick={() => {
                      const track = trackRef.current;
                      const child = track?.children[i] as HTMLElement | undefined;
                      if (track && child) {
                        track.scrollTo({ left: child.offsetLeft - track.offsetLeft, behavior: 'smooth' });
                      }
                    }}
                    onContextMenu={(e) => e.preventDefault()}
                  />
                ))}
              </div>
            </div>
          )}
        </div>

        {/* 2. 기본 정보 */}
        <div className="form-card">
          <h2 className="form-group-title">기본 정보</h2>

          <div className="form-field">
            <label htmlFor="room-name" className="field-label">
              매물 이름 <span className="req-mark">*</span>
            </label>
            <input
              id="room-name"
              type="text"
              className={`text-input${invalidIds['room-name'] ? ' is-invalid' : ''}`}
              placeholder="예: 상도동 햇살빌라"
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                if (invalidIds['room-name']) setInvalidIds((p) => ({ ...p, 'room-name': false }));
              }}
            />
          </div>

          <div className="form-field">
            <label htmlFor="room-address" className="field-label">
              주소
            </label>
            <input
              id="room-address"
              type="text"
              className="text-input"
              placeholder="예: 서울 동작구 상도로 123"
              value={address}
              onChange={(e) => setAddress(e.target.value)}
            />
          </div>

          <div className="form-field">
            <span className="field-label">거래 형태</span>
            <div className="choice-wrap">
              {(['월세', '전세'] as DealType[]).map((type) => (
                <button
                  key={type}
                  type="button"
                  className={`choice-btn${dealType === type ? ' is-selected' : ''}`}
                  aria-pressed={dealType === type}
                  onClick={() => setDealType(type)}
                >
                  {type}
                </button>
              ))}
            </div>
          </div>

          <div className="form-grid">
            <div className="form-field">
              <label htmlFor="room-deposit" className="field-label">
                <span id="deposit-label">{dealType === '전세' ? '전세금' : '보증금'}</span>{' '}
                <span className="req-mark">*</span>
              </label>
              <div className="unit-input">
                <input
                  id="room-deposit"
                  type="number"
                  min={0}
                  className={`number-input${invalidIds['room-deposit'] ? ' is-invalid' : ''}`}
                  placeholder={dealType === '전세' ? '15000' : '1000'}
                  value={deposit}
                  onChange={(e) => {
                    setDeposit(e.target.value);
                    if (invalidIds['room-deposit']) {
                      setInvalidIds((p) => ({ ...p, 'room-deposit': false }));
                    }
                  }}
                />
                <span className="unit">만원</span>
              </div>
            </div>

            <div className="form-field" id="rent-field" hidden={dealType === '전세'}>
              <label htmlFor="room-rent" className="field-label">
                월세 <span className="req-mark">*</span>
              </label>
              <div className="unit-input">
                <input
                  id="room-rent"
                  type="number"
                  min={0}
                  className={`number-input${invalidIds['room-rent'] ? ' is-invalid' : ''}`}
                  placeholder="50"
                  value={rent}
                  onChange={(e) => {
                    setRent(e.target.value);
                    if (invalidIds['room-rent']) {
                      setInvalidIds((p) => ({ ...p, 'room-rent': false }));
                    }
                  }}
                />
                <span className="unit">만원</span>
              </div>
            </div>

            <div className="form-field">
              <label htmlFor="room-fee" className="field-label">
                관리비
              </label>
              <div className="unit-input">
                <input
                  id="room-fee"
                  type="number"
                  min={0}
                  className="number-input"
                  placeholder="5"
                  value={fee}
                  onChange={(e) => setFee(e.target.value)}
                />
                <span className="unit">만원</span>
              </div>
            </div>
          </div>

          <div className="form-field">
            <span className="field-label">관리비 포함 항목</span>
            <div className="fee-items-wrap">
              {FEE_ITEMS.map((item) => {
                const selected = feeItems.includes(item);
                return (
                  <button
                    key={item}
                    type="button"
                    className={`fee-chip-btn${selected ? ' is-selected' : ''}`}
                    aria-pressed={selected}
                    onClick={() => toggleFeeItem(item)}
                  >
                    {item}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* 3. 방 정보 */}
        <div className="form-card">
          <h2 className="form-group-title">방 정보</h2>

          <div className="form-grid">
            <div className="form-field">
              <label htmlFor="room-area" className="field-label">
                전용면적 <span className="req-mark">*</span>
              </label>
              <div className="unit-input">
                <input
                  id="room-area"
                  type="number"
                  min={0}
                  step="0.1"
                  className={`number-input${invalidIds['room-area'] ? ' is-invalid' : ''}`}
                  placeholder="23"
                  value={area}
                  onChange={(e) => {
                    setArea(e.target.value);
                    if (invalidIds['room-area']) {
                      setInvalidIds((p) => ({ ...p, 'room-area': false }));
                    }
                  }}
                />
                <span className="unit">㎡</span>
              </div>
            </div>

            <div className="form-field">
              <label htmlFor="room-time" className="field-label">
                이동 시간 <span className="req-mark">*</span>
              </label>
              <div className="unit-input">
                <input
                  id="room-time"
                  type="number"
                  min={0}
                  className={`number-input${invalidIds['room-time'] ? ' is-invalid' : ''}`}
                  placeholder="10"
                  value={time}
                  onChange={(e) => {
                    setTime(e.target.value);
                    if (invalidIds['room-time']) {
                      setInvalidIds((p) => ({ ...p, 'room-time': false }));
                    }
                  }}
                />
                <span className="unit">분</span>
              </div>
            </div>

            <div className="form-field">
              <label htmlFor="room-rooms" className="field-label">
                방 수
              </label>
              <div className="unit-input">
                <input
                  id="room-rooms"
                  type="number"
                  min={0}
                  className="number-input"
                  placeholder="1"
                  value={roomsCount}
                  onChange={(e) => setRoomsCount(e.target.value)}
                />
                <span className="unit">개</span>
              </div>
            </div>

            <div className="form-field">
              <label htmlFor="room-baths" className="field-label">
                욕실 수
              </label>
              <div className="unit-input">
                <input
                  id="room-baths"
                  type="number"
                  min={0}
                  className="number-input"
                  placeholder="1"
                  value={bathsCount}
                  onChange={(e) => setBathsCount(e.target.value)}
                />
                <span className="unit">개</span>
              </div>
            </div>

            <div className="form-field">
              <label htmlFor="room-floor" className="field-label">
                해당 층
              </label>
              <div className="floor-input">
                <input
                  id="room-floor"
                  type="number"
                  className="number-input"
                  placeholder="3"
                  value={floor}
                  onChange={(e) => setFloor(e.target.value)}
                />
                <span className="unit">층</span>
              </div>
            </div>

            <div className="form-field">
              <label htmlFor="room-total-floor" className="field-label">
                전체 층
              </label>
              <div className="floor-input">
                <input
                  id="room-total-floor"
                  type="number"
                  min={1}
                  className="number-input"
                  placeholder="5"
                  value={totalFloor}
                  onChange={(e) => setTotalFloor(e.target.value)}
                />
                <span className="unit">층</span>
              </div>
            </div>

            <div className="form-field">
              <label htmlFor="room-age" className="field-label">
                건물 연식
              </label>
              <div className="unit-input">
                <input
                  id="room-age"
                  type="number"
                  min={0}
                  className="number-input"
                  placeholder="8"
                  value={age}
                  onChange={(e) => setAge(e.target.value)}
                />
                <span className="unit">년차</span>
              </div>
            </div>
          </div>

          <div className="form-field">
            <span className="field-label">방향</span>
            <div className="choice-wrap">
              {['남', '동', '서', '북', '미확인'].map((dir) => (
                <button
                  key={dir}
                  type="button"
                  className={`choice-btn${direction === dir ? ' is-selected' : ''}`}
                  aria-pressed={direction === dir}
                  onClick={() => setDirection(dir)}
                >
                  {dir === '미확인' ? '미확인' : `${dir}향`}
                </button>
              ))}
            </div>
          </div>

          <div className="form-grid form-grid-choice">
            <div className="form-field">
              <span className="field-label">반려동물</span>
              <div className="choice-wrap">
                {[
                  { val: 'O', label: '가능' },
                  { val: 'X', label: '불가' },
                  { val: '미확인', label: '미확인' },
                ].map((opt) => (
                  <button
                    key={opt.val}
                    type="button"
                    className={`choice-btn${pet === opt.val ? ' is-selected' : ''}`}
                    aria-pressed={pet === opt.val}
                    onClick={() => setPet(opt.val)}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="form-field">
              <span className="field-label">주차</span>
              <div className="choice-wrap">
                {[
                  { val: 'O', label: '가능' },
                  { val: 'X', label: '불가' },
                  { val: '미확인', label: '미확인' },
                ].map((opt) => (
                  <button
                    key={opt.val}
                    type="button"
                    className={`choice-btn${parking === opt.val ? ' is-selected' : ''}`}
                    aria-pressed={parking === opt.val}
                    onClick={() => setParking(opt.val)}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="form-field">
            <label htmlFor="room-move-in" className="field-label">
              입주 가능일
            </label>
            <input
              id="room-move-in"
              type="date"
              className="date-input"
              disabled={moveNow}
              value={moveNow ? '' : moveIn}
              onChange={(e) => setMoveIn(e.target.value)}
            />
            <div className="check-inline">
              <label>
                <input
                  type="checkbox"
                  id="room-move-now"
                  checked={moveNow}
                  onChange={(e) => {
                    setMoveNow(e.target.checked);
                    if (e.target.checked) setMoveIn('');
                  }}
                />
                즉시 입주
              </label>
              <label>
                <input
                  type="checkbox"
                  id="room-move-nego"
                  checked={moveNego}
                  onChange={(e) => setMoveNego(e.target.checked)}
                />
                협의 가능
              </label>
            </div>
          </div>
        </div>

        {/* 4. 방문 일정과 연락처 */}
        <div className="form-card">
          <h2 className="form-group-title">방문 일정과 연락처</h2>
          <div className="form-grid form-grid-2">
            <div className="form-field">
              <label htmlFor="room-visit-date" className="field-label">
                방문 예정일
              </label>
              <input
                id="room-visit-date"
                type="date"
                className="date-input"
                value={visitDate}
                onChange={(e) => setVisitDate(e.target.value)}
              />
            </div>

            <div className="form-field">
              <label htmlFor="room-visit-time" className="field-label">
                방문 시간
              </label>
              <input
                id="room-visit-time"
                type="time"
                className="date-input"
                value={visitTime}
                onChange={(e) => setVisitTime(e.target.value)}
              />
            </div>
          </div>

          <div className="form-grid">
            <div className="form-field">
              <label htmlFor="room-agent" className="field-label">
                중개사 이름
              </label>
              <input
                id="room-agent"
                type="text"
                className="text-input"
                placeholder="예: 상도공인중개사"
                value={agent}
                onChange={(e) => setAgent(e.target.value)}
              />
            </div>

            <div className="form-field">
              <label htmlFor="room-phone" className="field-label">
                연락처
              </label>
              <input
                id="room-phone"
                type="tel"
                className="text-input"
                placeholder="010-1234-5678"
                value={phone}
                onChange={(e) => setPhone(formatPhone(e.target.value))}
              />
            </div>
          </div>
        </div>

        {/* 5. 추가 메모 */}
        <div className="form-card">
          <h2 className="form-group-title">추가 메모</h2>
          <div className="form-field">
            <label htmlFor="room-safety" className="field-label">
              계약 안전
            </label>
            <input
              id="room-safety"
              type="text"
              className="text-input"
              placeholder="예: 등기부등본 확인, 보증보험 가능"
              value={safety}
              onChange={(e) => setSafety(e.target.value)}
            />
          </div>
          <div className="form-field">
            <label htmlFor="room-feature" className="field-label">
              특징
            </label>
            <input
              id="room-feature"
              type="text"
              className="text-input"
              placeholder="예: 풀옵션, 남향, 역세권"
              value={feature}
              onChange={(e) => setFeature(e.target.value)}
            />
          </div>
          <div className="form-field">
            <label htmlFor="room-etc" className="field-label">
              기타
            </label>
            <textarea
              id="room-etc"
              className="textarea-input"
              placeholder="기타 참고할 내용을 적어 주세요"
              value={etc}
              onChange={(e) => setEtc(e.target.value)}
            />
          </div>
        </div>

        {isEdit && (
          <div className="form-card edit-continue-card" id="edit-continue-card">
            <h2 className="form-group-title">이어서 평가하기</h2>
            <div className="edit-continue-btns">
              <button
                type="button"
                className="btn-continue"
                onClick={() => handleContinueEditTo('checklist')}
              >
                현장 체크리스트
              </button>
              <button
                type="button"
                className="btn-continue"
                onClick={() => handleContinueEditTo('memo')}
              >
                별점·메모
              </button>
            </div>
          </div>
        )}
      </div>

      <div className="bottom-bar">
        {isEdit && (
          <button
            type="button"
            id="delete-room-btn"
            className="btn-danger-outline btn-narrow"
            onClick={handleDelete}
          >
            삭제
          </button>
        )}
        <button
          type="button"
          id="submit-room-btn"
          className="btn-primary"
          onClick={handleSubmit}
        >
          {isEdit ? '수정' : '등록'}
        </button>
      </div>
    </>
  );
}
