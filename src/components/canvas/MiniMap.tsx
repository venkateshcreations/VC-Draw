import React, { useState, useRef, useMemo } from 'react';
import { useDiagramStore } from '../../state/diagramStore';
import { Map, ChevronDown, ChevronUp } from 'lucide-react';

interface MiniMapProps {
  canvasWidth: number;
  canvasHeight: number;
}

export const MiniMap: React.FC<MiniMapProps> = ({ canvasWidth, canvasHeight }) => {
  const [collapsed, setCollapsed] = useState(false);
  const document = useDiagramStore((s) => s.document);
  const setViewOffset = useDiagramStore((s) => s.setViewOffset);
  const activePage = document.pages[document.activePageIndex] || document.pages[0];
  const { zoom, viewOffset } = activePage.settings;

  const elements = Object.values(activePage.elements);

  const mapW = 180;
  const mapH = 120;

  // Compute bounding box of all elements on the canvas
  const contentBounds = useMemo(() => {
    let minX = 0, minY = 0, maxX = 1600, maxY = 1000;
    if (elements.length > 0) {
      minX = Math.min(0, ...elements.filter(e => e.type !== 'connector').map(e => e.bounds.x));
      minY = Math.min(0, ...elements.filter(e => e.type !== 'connector').map(e => e.bounds.y));
      maxX = Math.max(1600, ...elements.filter(e => e.type !== 'connector').map(e => e.bounds.x + e.bounds.width));
      maxY = Math.max(1000, ...elements.filter(e => e.type !== 'connector').map(e => e.bounds.y + e.bounds.height));
    }
    const padding = 100;
    return {
      x: minX - padding,
      y: minY - padding,
      width: Math.max(800, maxX - minX + padding * 2),
      height: Math.max(600, maxY - minY + padding * 2),
    };
  }, [elements]);

  const scale = Math.min(mapW / contentBounds.width, mapH / contentBounds.height);

  // Viewport rectangle in mini-map coordinate space
  const viewportX = (-viewOffset.x / zoom - contentBounds.x) * scale;
  const viewportY = (-viewOffset.y / zoom - contentBounds.y) * scale;
  const viewportW = Math.max(16, (canvasWidth / zoom) * scale);
  const viewportH = Math.max(12, (canvasHeight / zoom) * scale);

  const isDraggingRef = useRef(false);

  const handlePointerDown = (e: React.PointerEvent) => {
    e.stopPropagation();
    isDraggingRef.current = true;
    (e.target as HTMLElement).setPointerCapture(e.pointerId);
    handlePointerMove(e);
  };

  const handlePointerMove = (e: React.PointerEvent) => {
    if (!isDraggingRef.current) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const clickX = e.clientX - rect.left;
    const clickY = e.clientY - rect.top;

    const targetCanvasX = contentBounds.x + clickX / scale;
    const targetCanvasY = contentBounds.y + clickY / scale;

    const newOffsetX = -(targetCanvasX - (canvasWidth / 2) / zoom) * zoom;
    const newOffsetY = -(targetCanvasY - (canvasHeight / 2) / zoom) * zoom;

    setViewOffset({ x: Math.round(newOffsetX), y: Math.round(newOffsetY) });
  };

  const handlePointerUp = (e: React.PointerEvent) => {
    isDraggingRef.current = false;
  };

  if (collapsed) {
    return (
      <button
        onMouseDown={(e) => e.stopPropagation()}
        onMouseUp={(e) => e.stopPropagation()}
        onClick={(e) => {
          e.stopPropagation();
          setCollapsed(false);
        }}
        className="absolute bottom-4 right-4 z-30 p-2 bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl shadow-lg hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 transition-all flex items-center gap-1.5 text-xs font-semibold"
        title="Open Canvas Navigator"
      >
        <Map className="w-4 h-4 text-blue-600" />
        <span>Minimap</span>
        <ChevronUp className="w-3.5 h-3.5" />
      </button>
    );
  }

  return (
    <div
      onMouseDown={(e) => e.stopPropagation()}
      onMouseUp={(e) => e.stopPropagation()}
      onClick={(e) => e.stopPropagation()}
      className="absolute bottom-4 right-4 z-30 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border border-slate-200 dark:border-slate-800 rounded-2xl shadow-2xl p-2 select-none overflow-hidden animate-in fade-in zoom-in-95 duration-100"
    >
      {/* Header bar */}
      <div className="flex items-center justify-between pb-1.5 mb-1.5 border-b border-slate-200 dark:border-slate-800 text-[11px] font-bold text-slate-600 dark:text-slate-300">
        <div className="flex items-center gap-1.5">
          <Map className="w-3.5 h-3.5 text-blue-600" />
          <span>Navigator</span>
        </div>
        <button
          onClick={() => setCollapsed(true)}
          className="p-0.5 rounded hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-400 hover:text-slate-600"
          title="Minimize"
        >
          <ChevronDown className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* SVG Map Thumbnail */}
      <div
        className="relative cursor-pointer bg-slate-50 dark:bg-slate-950 rounded-xl overflow-hidden border border-slate-200 dark:border-slate-800"
        style={{ width: `${mapW}px`, height: `${mapH}px` }}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
      >
        <svg
          width={mapW}
          height={mapH}
          viewBox={`${contentBounds.x} ${contentBounds.y} ${contentBounds.width} ${contentBounds.height}`}
          className="w-full h-full pointer-events-none"
        >
          {elements.map((el) => {
            if (el.type === 'connector') return null;
            if (el.type === 'freehand') {
              return (
                <path
                  key={el.id}
                  d={el.svgPath || ''}
                  fill="none"
                  stroke={el.style?.strokeColor || '#3b82f6'}
                  strokeWidth={Math.max(4, el.style?.strokeWidth || 3)}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  opacity={el.style?.opacity ?? 0.85}
                />
              );
            }
            return (
              <rect
                key={el.id}
                x={el.bounds.x}
                y={el.bounds.y}
                width={el.bounds.width}
                height={el.bounds.height}
                rx="4"
                fill="#93c5fd"
                stroke="#3b82f6"
                strokeWidth="2"
                opacity="0.8"
              />
            );
          })}
        </svg>

        {/* Viewport Box */}
        <div
          className="absolute border-2 border-blue-600 bg-blue-500/20 rounded pointer-events-none transition-all duration-75"
          style={{
            left: `${Math.max(0, Math.min(mapW - 10, viewportX))}px`,
            top: `${Math.max(0, Math.min(mapH - 10, viewportY))}px`,
            width: `${Math.min(mapW, viewportW)}px`,
            height: `${Math.min(mapH, viewportH)}px`,
          }}
        />
      </div>
    </div>
  );
};
