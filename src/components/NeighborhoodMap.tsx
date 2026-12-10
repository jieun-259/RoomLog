/**
 * 동네 간략 지도 컴포넌트
 * - 생활권 구역 필터, 드래그 이동 및 확대/축소 카메라 제어,
 *   매물 순위 핀 배치, 하단 선택 매물 미리보기 카드를 제공합니다.
 */
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useApp } from '../context/AppContext';
import type { HomeSort, Room } from '../types/room';
import {
  calcDistanceFromReference,
  MAP_ZONES,
  type MapZoneId,
  projectToSchematicMap,
  resolveAddressGeo,
} from '../utils/geo';
import { calcScoreParts, isRoomEvaluated } from '../utils/score';
import { formatPrice } from '../utils/storage';

interface NeighborhoodMapProps {
  rooms: Room[];
  activeRooms: Room[];
  rankMap: Map<string | number, number>;
  homeSort: HomeSort;
}

interface PositionedPin {
  room: Room;
  x: number;
  y: number;
  zone: MapZoneId;
  zoneLabel: string;
  rank: number;
  score: number | null;
  distKm: number;
  distMin: number;
  distMode: '도보' | '이동';
}

// 지도 카메라 중심 좌표(cx, cy)와 배율(zoom)
interface CameraState {
  cx: number;
  cy: number;
  zoom: number;
}

const DEFAULT_CAMERA: CameraState = { cx: 400, cy: 240, zoom: 1 };
const MIN_ZOOM = 1;
const MAX_ZOOM = 3;
const ZONE_ZOOM = 2.05;

function clamp(val: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, val));
}

export function NeighborhoodMap({
  rooms,
  activeRooms,
  rankMap,
  homeSort,
}: NeighborhoodMapProps) {
  const { weights, referenceAddress, distanceGoodMin, navigate, isDark } = useApp();
  const [zoneFilter, setZoneFilter] = useState<'all' | MapZoneId>('all');
  const [selectedId, setSelectedId] = useState<string | number | null>(
    () => rooms[0]?.id ?? null,
  );
  const [camera, setCamera] = useState<CameraState>(DEFAULT_CAMERA);
  const [isDragging, setIsDragging] = useState(false);

  const viewportRef = useRef<HTMLDivElement>(null);
  const [viewportSize, setViewportSize] = useState({ w: 640, h: 420 });

  const dragRef = useRef<{
    active: boolean;
    pointerId: number;
    startX: number;
    startY: number;
    startCx: number;
    startCy: number;
    moved: boolean;
  }>({
    active: false,
    pointerId: -1,
    startX: 0,
    startY: 0,
    startCx: 400,
    startCy: 240,
    moved: false,
  });
  const suppressClickRef = useRef(false);

  // 지도 컨테이너 크기를 실시간 측정해 SVG 확대 시에도 HTML 핀/버튼 크기가 뭉개지지 않게 좌표 계산
  useEffect(() => {
    const el = viewportRef.current;
    if (!el) return;

    const updateSize = () => {
      const rect = el.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        setViewportSize({ w: rect.width, h: rect.height });
      }
    };

    updateSize();
    if (typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(updateSize);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const refPoint = useMemo(() => {
    if (!referenceAddress.trim()) return null;
    const geo = resolveAddressGeo(referenceAddress);
    const proj = projectToSchematicMap(geo);
    return { geo, ...proj };
  }, [referenceAddress]);

  const pins = useMemo<PositionedPin[]>(() => {
    const raw = rooms.map((room) => {
      const geo = resolveAddressGeo(room.address || room.name);
      const { x, y } = projectToSchematicMap(geo);
      const dist = calcDistanceFromReference(room, referenceAddress);
      const evaluated = !room.closed && isRoomEvaluated(room);
      const score = evaluated
        ? calcScoreParts(room, activeRooms, weights, referenceAddress).total
        : null;
      return {
        room,
        x,
        y,
        zone: geo.zone,
        zoneLabel: geo.zoneLabel,
        rank: rankMap.get(room.id) || 0,
        score,
        distKm: dist.distanceKm,
        distMin: dist.minutes,
        distMode: dist.mode,
      };
    });

    // 가까운 매물 핀끼리 겹쳐 클릭하기 어려워지지 않도록 황금각 방향으로 살짝 띄워 배치
    for (let i = 0; i < raw.length; i += 1) {
      for (let j = i + 1; j < raw.length; j += 1) {
        const dx = raw[j].x - raw[i].x;
        const dy = raw[j].y - raw[i].y;
        const d = Math.hypot(dx, dy);
        if (d < 44) {
          const angle = ((j * 137.5) % 360) * (Math.PI / 180);
          raw[j].x = clamp(raw[j].x + Math.cos(angle) * 34, 56, 744);
          raw[j].y = clamp(raw[j].y + Math.sin(angle) * 30, 56, 424);
        }
      }
    }

    return raw;
  }, [activeRooms, rankMap, referenceAddress, rooms, weights]);

  const visiblePins = useMemo(
    () => (zoneFilter === 'all' ? pins : pins.filter((p) => p.zone === zoneFilter)),
    [pins, zoneFilter],
  );

  const selectedPin = useMemo(() => {
    const found = visiblePins.find((p) => String(p.room.id) === String(selectedId));
    return found || visiblePins[0] || null;
  }, [selectedId, visiblePins]);

  const zoneCounts = useMemo(() => {
    const counts: Record<string, number> = { all: pins.length };
    MAP_ZONES.forEach((z) => {
      counts[z.id] = pins.filter((p) => p.zone === z.id).length;
    });
    return counts;
  }, [pins]);

  // SVG 월드 좌표(800x480)를 현재 화면 픽셀 좌표로 변환하는 투영 함수
  const baseScale = useMemo(
    () => Math.min(viewportSize.w / 700, viewportSize.h / 420),
    [viewportSize.h, viewportSize.w],
  );
  const scale = baseScale * camera.zoom;
  const viewW = viewportSize.w / scale;
  const viewH = viewportSize.h / scale;
  const viewX = camera.cx - viewW / 2;
  const viewY = camera.cy - viewH / 2;

  const toScreen = (wx: number, wy: number) => ({
    left: (wx - viewX) * scale,
    top: (wy - viewY) * scale,
  });

  // 구역 칩 또는 지도 라벨 클릭 시 해당 구역 중심으로 부드럽게 줌인
  const handleSelectZone = (nextZone: 'all' | MapZoneId) => {
    if (nextZone === 'all') {
      setZoneFilter('all');
      setCamera(DEFAULT_CAMERA);
      return;
    }

    setZoneFilter(nextZone);
    const zoneMeta = MAP_ZONES.find((z) => z.id === nextZone);
    const zonePins = pins.filter((p) => p.zone === nextZone);

    if (zonePins.length > 0) {
      const avgX = zonePins.reduce((acc, p) => acc + p.x, 0) / zonePins.length;
      const avgY = zonePins.reduce((acc, p) => acc + p.y, 0) / zonePins.length;
      const focusX = zoneMeta ? (avgX * 2 + zoneMeta.cx) / 3 : avgX;
      const focusY = zoneMeta ? (avgY * 2 + zoneMeta.cy) / 3 : avgY;
      setCamera({
        cx: clamp(focusX, 90, 710),
        cy: clamp(focusY, 60, 420),
        zoom: ZONE_ZOOM,
      });
      if (!zonePins.some((p) => String(p.room.id) === String(selectedId))) {
        setSelectedId(zonePins[0].room.id);
      }
    } else if (zoneMeta) {
      setCamera({
        cx: clamp(zoneMeta.cx, 90, 710),
        cy: clamp(zoneMeta.cy, 60, 420),
        zoom: ZONE_ZOOM,
      });
    }
  };

  const handleZoomStep = (delta: number) => {
    setCamera((prev) => ({
      ...prev,
      zoom: clamp(Number((prev.zoom + delta).toFixed(2)), MIN_ZOOM, MAX_ZOOM),
    }));
  };

  const handleResetView = () => {
    setZoneFilter('all');
    setCamera(DEFAULT_CAMERA);
  };

  // 지도 배경 드래그 이동(패닝) 시작
  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    const target = e.target as HTMLElement;
    if (target.closest('.map-zoom-controls') || target.closest('.map-pin-btn') || target.closest('.map-zone-btn')) {
      return;
    }
    dragRef.current = {
      active: true,
      pointerId: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      startCx: camera.cx,
      startCy: camera.cy,
      moved: false,
    };
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragRef.current.active || dragRef.current.pointerId !== e.pointerId) return;
    const dx = e.clientX - dragRef.current.startX;
    const dy = e.clientY - dragRef.current.startY;
    if (!dragRef.current.moved && Math.hypot(dx, dy) > 6) {
      dragRef.current.moved = true;
      setIsDragging(true);
      try {
        viewportRef.current?.setPointerCapture(e.pointerId);
      } catch {
        // Ignore if capture is unsupported
      }
    }
    if (dragRef.current.moved) {
      const nextCx = clamp(dragRef.current.startCx - dx / scale, 80, 720);
      const nextCy = clamp(dragRef.current.startCy - dy / scale, 50, 430);
      setCamera((prev) => ({ ...prev, cx: nextCx, cy: nextCy }));
    }
  };

  const handlePointerEnd = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragRef.current.active || dragRef.current.pointerId !== e.pointerId) return;
    if (dragRef.current.moved) {
      suppressClickRef.current = true;
      window.setTimeout(() => {
        suppressClickRef.current = false;
      }, 60);
    }
    dragRef.current.active = false;
    setIsDragging(false);
    try {
      if (viewportRef.current?.hasPointerCapture(e.pointerId)) {
        viewportRef.current.releasePointerCapture(e.pointerId);
      }
    } catch {
      // Ignore release errors
    }
  };

  const markSrc = isDark ? './img/icon-mark-dark.svg' : './img/icon-mark.svg';

  const sortBadgeText = (pin: PositionedPin) => {
    if (pin.rank > 0) return `${pin.rank}위`;
    if (homeSort === 'price') return `${pin.room.rent || Math.round(pin.room.deposit / 100)}`;
    return pin.room.name.slice(0, 2);
  };

  const isDefaultView =
    zoneFilter === 'all' &&
    Math.abs(camera.zoom - 1) < 0.05 &&
    Math.abs(camera.cx - DEFAULT_CAMERA.cx) < 5 &&
    Math.abs(camera.cy - DEFAULT_CAMERA.cy) < 5;

  return (
    <div className="map-card">
      <div className="map-zone-chips" role="tablist" aria-label="구역 필터">
        <button
          type="button"
          className={`map-zone-chip${zoneFilter === 'all' ? ' is-active' : ''}`}
          onClick={() => handleSelectZone('all')}
        >
          전체 <span>{zoneCounts.all}</span>
        </button>
        {MAP_ZONES.filter((z) => zoneCounts[z.id] > 0).map((z) => (
          <button
            key={z.id}
            type="button"
            className={`map-zone-chip${zoneFilter === z.id ? ' is-active' : ''}`}
            onClick={() => handleSelectZone(zoneFilter === z.id ? 'all' : z.id)}
          >
            {z.label} <span>{zoneCounts[z.id]}</span>
          </button>
        ))}
      </div>

      <div
        ref={viewportRef}
        className={`map-svg-wrap map-viewport${isDragging ? ' is-dragging' : ''}`}
        style={{ touchAction: camera.zoom > 1 ? 'none' : 'pan-y' }}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerEnd}
        onPointerCancel={handlePointerEnd}
      >
        <svg
          viewBox={`${viewX} ${viewY} ${viewW} ${viewH}`}
          preserveAspectRatio="none"
          className="map-svg"
          role="img"
          aria-label="구역별 매물 간략 지도"
        >
          <defs>
            <pattern id="map-subtle-grid" width="40" height="40" patternUnits="userSpaceOnUse">
              <path d="M 40 0 L 0 0 0 40" fill="none" className="map-grid-line" />
            </pattern>
          </defs>
          <rect
            x={viewX - 40}
            y={viewY - 40}
            width={viewW + 80}
            height={viewH + 80}
            fill="url(#map-subtle-grid)"
          />

          {/* Han River subtle band across north edge */}
          <path
            d="M -600 42 Q 160 12 420 44 T 1400 28 L 1400 -600 L -600 -600 Z"
            className="map-river"
          />

          {/* Major transit corridors */}
          <path
            d="M 90 120 Q 320 95 620 115"
            className="map-corridor"
            vectorEffect="non-scaling-stroke"
          />
          <path
            d="M 145 255 Q 390 235 660 328"
            className="map-corridor"
            vectorEffect="non-scaling-stroke"
          />
          <path
            d="M 195 118 L 295 382 L 655 328"
            className="map-corridor"
            vectorEffect="non-scaling-stroke"
          />
          <path
            d="M 525 112 L 390 235 L 295 382"
            className="map-corridor"
            vectorEffect="non-scaling-stroke"
          />

          {/* Zone soft regions */}
          {MAP_ZONES.map((z) => {
            const active = zoneFilter === 'all' || zoneFilter === z.id;
            return (
              <g key={z.id} className={`map-zone-node${active ? '' : ' is-dim'}`}>
                <circle cx={z.cx} cy={z.cy} r={64} className="map-zone-circle" />
                <circle cx={z.cx} cy={z.cy} r={3.5} className="map-zone-dot" />
              </g>
            );
          })}

          {/* Reference anchor dot & halo */}
          {refPoint && (
            <g transform={`translate(${refPoint.x}, ${refPoint.y})`}>
              <circle r="18" className="map-ref-halo" />
              <circle r="5.5" className="map-ref-dot" vectorEffect="non-scaling-stroke" />
            </g>
          )}

          {/* Distance line from selected pin to reference hub */}
          {refPoint && selectedPin && (
            <line
              x1={refPoint.x}
              y1={refPoint.y}
              x2={selectedPin.x}
              y2={selectedPin.y}
              className="map-dist-line"
              vectorEffect="non-scaling-stroke"
            />
          )}
        </svg>

        {/* Crisp non-scaling HTML overlay */}
        <div className="map-overlay" aria-hidden={false}>
          {MAP_ZONES.map((z) => {
            const active = zoneFilter === 'all' || zoneFilter === z.id;
            const pos = toScreen(z.cx, z.cy - 40);
            return (
              <button
                key={z.id}
                type="button"
                className={`map-zone-btn${zoneFilter === z.id ? ' is-selected' : ''}${
                  active ? '' : ' is-dim'
                }`}
                style={{ left: `${pos.left}px`, top: `${pos.top}px` }}
                onClick={() => {
                  if (suppressClickRef.current) return;
                  handleSelectZone(zoneFilter === z.id ? 'all' : z.id);
                }}
              >
                {z.label}
              </button>
            );
          })}

          {refPoint && (() => {
            const pos = toScreen(refPoint.x, refPoint.y);
            return (
              <div
                className="map-ref-badge"
                style={{ left: `${pos.left}px`, top: `${pos.top}px` }}
              >
                기준 · {refPoint.geo.matchedLabel.slice(0, 6)}
              </div>
            );
          })()}

          {visiblePins.map((pin) => {
            const isSelected = selectedPin && String(selectedPin.room.id) === String(pin.room.id);
            const isTop = pin.rank >= 1 && pin.rank <= 3;
            const isGoodDist = pin.distMin > 0 && pin.distMin <= distanceGoodMin;
            const pos = toScreen(pin.x, pin.y);
            const showExtendedLabel = camera.zoom >= 1.75 || isSelected;
            const badge = sortBadgeText(pin);
            return (
              <button
                key={pin.room.id}
                type="button"
                className={`map-pin-btn tabular-nums${isSelected ? ' is-selected' : ''}${
                  isTop ? ' is-top' : ''
                }${isGoodDist ? ' is-good-dist' : ''}`}
                style={{ left: `${pos.left}px`, top: `${pos.top}px` }}
                onClick={() => {
                  if (suppressClickRef.current) return;
                  setSelectedId(pin.room.id);
                }}
              >
                <span>{badge}</span>
                {showExtendedLabel && pin.room.name && (
                  <em className="map-pin-name">{pin.room.name.slice(0, 6)}</em>
                )}
              </button>
            );
          })}
        </div>

        {/* Zoom Controls */}
        <div className="map-zoom-controls" role="group" aria-label="지도 확대 축소">
          <button
            type="button"
            className="map-zoom-btn"
            aria-label="지도 확대"
            disabled={camera.zoom >= MAX_ZOOM}
            onClick={() => handleZoomStep(0.5)}
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.3" strokeLinecap="round" aria-hidden="true">
              <path d="M12 5v14M5 12h14" />
            </svg>
          </button>
          <button
            type="button"
            className="map-zoom-btn"
            aria-label="지도 축소"
            disabled={camera.zoom <= MIN_ZOOM}
            onClick={() => handleZoomStep(-0.5)}
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.3" strokeLinecap="round" aria-hidden="true">
              <path d="M5 12h14" />
            </svg>
          </button>
          {!isDefaultView && (
            <button
              type="button"
              className="map-zoom-btn is-reset"
              aria-label="전체 지도 보기"
              onClick={handleResetView}
            >
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M3 12a9 9 0 1 0 3-6.7L3 8" />
                <path d="M3 3v5h5" />
              </svg>
            </button>
          )}
        </div>
      </div>

      {selectedPin ? (
        <a
          href={`?view=detail&id=${selectedPin.room.id}`}
          className="map-preview"
          onClick={(e) => {
            e.preventDefault();
            navigate('detail', selectedPin.room.id);
          }}
        >
          <span className="map-preview-thumb">
            {selectedPin.room.photo ? (
              <img src={selectedPin.room.photo} alt="" referrerPolicy="no-referrer" />
            ) : (
              <img src={markSrc} alt="" className="is-empty" />
            )}
          </span>
          <span className="map-preview-body">
            <span className="map-preview-top">
              {selectedPin.rank > 0 && (
                <span
                  className={`rank-badge${
                    selectedPin.rank <= 3 ? ` is-top is-top${selectedPin.rank}` : ''
                  }`}
                >
                  {selectedPin.rank}위
                </span>
              )}
              <strong>{selectedPin.room.name}</strong>
              <span className="map-preview-zone">· {selectedPin.zoneLabel}</span>
            </span>
            <span className="map-preview-meta tabular-nums">
              {formatPrice(selectedPin.room)} · {selectedPin.distMode} {selectedPin.distMin}분 (
              {selectedPin.distKm}km)
            </span>
          </span>
          <span className="map-preview-score tabular-nums">
            {selectedPin.score !== null ? `${selectedPin.score}점` : '평가 전'}
          </span>
        </a>
      ) : (
        <p className="room-empty-text">해당 구역에 매물이 없어요.</p>
      )}
    </div>
  );
}
