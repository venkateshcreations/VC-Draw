import React, { useRef, useEffect, useState, useCallback, useMemo } from 'react';
import { useDiagramStore } from '../../state/diagramStore';
import { useUIStore } from '../../state/uiStore';
import { Ruler } from './Ruler';
import { MiniMap } from './MiniMap';
import { WhiteboardToolbar } from './WhiteboardToolbar';
import { DiagramElement, ConnectorStyle, DiagramPoint } from '../../types/diagram';
import { MaxGraphWrapper } from '../../diagram-engine/maxGraphWrapper';
import { SvgRenderer } from '../../diagram-engine/svgRenderer';
import {
  RotateCw,
  Trash2,
  ArrowRight,
  CornerDownRight,
  Spline,
} from 'lucide-react';

interface QuickShapeOption {
  type: string;
  label: string;
  icon: React.ReactNode;
  width: number;
  height: number;
  style: any;
}

const QUICK_SHAPES: QuickShapeOption[] = [
  {
    type: 'rectangle',
    label: 'Rectangle',
    icon: <rect x="2" y="4" width="16" height="12" rx="0" fill="none" stroke="currentColor" strokeWidth="2" />,
    width: 120,
    height: 60,
    style: { fillColor: '#eff6ff', strokeColor: '#3b82f6', strokeWidth: 2, rounded: false },
  },
  {
    type: 'rounded',
    label: 'Rounded',
    icon: <rect x="2" y="4" width="16" height="12" rx="3" fill="none" stroke="currentColor" strokeWidth="2" />,
    width: 120,
    height: 60,
    style: { fillColor: '#eff6ff', strokeColor: '#3b82f6', strokeWidth: 2, rounded: true },
  },
  {
    type: 'ellipse',
    label: 'Circle',
    icon: <circle cx="10" cy="10" r="7" fill="none" stroke="currentColor" strokeWidth="2" />,
    width: 80,
    height: 80,
    style: { fillColor: '#eff6ff', strokeColor: '#3b82f6', strokeWidth: 2 },
  },
  {
    type: 'diamond',
    label: 'Decision',
    icon: <polygon points="10,2 18,10 10,18 2,10" fill="none" stroke="currentColor" strokeWidth="2" />,
    width: 110,
    height: 80,
    style: { fillColor: '#fef3c7', strokeColor: '#d97706', strokeWidth: 2 },
  },
  {
    type: 'cylinder',
    label: 'Database',
    icon: (
      <g fill="none" stroke="currentColor" strokeWidth="1.8">
        <path d="M 4 5 L 4 15 A 6 3 0 0 0 16 15 L 16 5" />
        <ellipse cx="10" cy="5" rx="6" ry="3" />
      </g>
    ),
    width: 90,
    height: 90,
    style: { fillColor: '#f1f5f9', strokeColor: '#475569', strokeWidth: 2 },
  },
  {
    type: 'triangle',
    label: 'Triangle',
    icon: <polygon points="10,3 18,17 2,17" fill="none" stroke="currentColor" strokeWidth="2" />,
    width: 100,
    height: 80,
    style: { fillColor: '#ecfdf5', strokeColor: '#059669', strokeWidth: 2 },
  },
];

interface AlignmentGuide {
  type: 'x' | 'y';
  pos: number;
}

function pointsToSvgPath(points: DiagramPoint[]): string {
  if (points.length === 0) return '';
  if (points.length === 1) return `M ${points[0].x} ${points[0].y} L ${points[0].x + 0.1} ${points[0].y + 0.1}`;

  let d = `M ${points[0].x} ${points[0].y}`;
  for (let i = 1; i < points.length - 1; i++) {
    const xc = (points[i].x + points[i + 1].x) / 2;
    const yc = (points[i].y + points[i + 1].y) / 2;
    d += ` Q ${points[i].x} ${points[i].y} ${xc} ${yc}`;
  }
  const last = points[points.length - 1];
  d += ` L ${last.x} ${last.y}`;
  return d;
}

export const DiagramCanvas: React.FC = () => {
  const containerRef = useRef<HTMLDivElement>(null);
  const maxGraphContainerRef = useRef<HTMLDivElement>(null);
  const maxGraphWrapperRef = useRef<MaxGraphWrapper | null>(null);

  const workspaceMode = useUIStore((s) => s.workspaceMode);
  const whiteboardTool = useUIStore((s) => s.whiteboardTool);
  const penColor = useUIStore((s) => s.penColor);
  const penWidth = useUIStore((s) => s.penWidth);

  // Freehand Drawing State
  const [isFreehandDrawing, setIsFreehandDrawing] = useState(false);
  const [currentStrokePoints, setCurrentStrokePoints] = useState<DiagramPoint[]>([]);
  const [isErasing, setIsErasing] = useState(false);
  const [isLaserActive, setIsLaserActive] = useState(false);
  const [laserPoints, setLaserPoints] = useState<Array<{ x: number; y: number; time: number }>>([]);

  const document = useDiagramStore((s) => s.document);
  const selectedIds = useDiagramStore((s) => s.selectedIds);
  const setSelectedIds = useDiagramStore((s) => s.setSelectedIds);
  const updateElement = useDiagramStore((s) => s.updateElement);
  const updateElements = useDiagramStore((s) => s.updateElements);
  const addElement = useDiagramStore((s) => s.addElement);
  const addElements = useDiagramStore((s) => s.addElements);
  const removeElements = useDiagramStore((s) => s.removeElements);
  const setZoom = useDiagramStore((s) => s.setZoom);
  const setViewOffset = useDiagramStore((s) => s.setViewOffset);
  const activeTool = useDiagramStore((s) => s.activeTool);
  const setActiveTool = useDiagramStore((s) => s.setActiveTool);

  const activePage = document.pages[document.activePageIndex] || document.pages[0];
  const { zoom, viewOffset, showGrid, showRulers, backgroundColor } = activePage.settings;

  // Canvas Viewport Pan & Dimensions
  const [isPanning, setIsPanning] = useState(false);
  const [panStart, setPanStart] = useState({ x: 0, y: 0 });
  const [isSpacePressed, setIsSpacePressed] = useState(false);
  const [dimensions, setDimensions] = useState({ width: 1200, height: 800 });

  // Shape Manipulation States
  const [isDraggingShape, setIsDraggingShape] = useState(false);
  const [dragStartPos, setDragStartPos] = useState({ x: 0, y: 0 });
  const [resizingHandle, setResizingHandle] = useState<string | null>(null);
  const [isRotating, setIsRotating] = useState(false);
  const [isAdjustingRadius, setIsAdjustingRadius] = useState(false);
  const [activeGuides, setActiveGuides] = useState<AlignmentGuide[]>([]);

  // Connection Dragging & Magnetic Snapping States
  const [connectingSourceId, setConnectingSourceId] = useState<string | null>(null);
  const [connectingSourceAnchor, setConnectingSourceAnchor] = useState<'n' | 'e' | 's' | 'w'>('e');
  const [connectLineEnd, setConnectLineEnd] = useState<DiagramPoint | null>(null);
  const [hoveredTargetShapeId, setHoveredTargetShapeId] = useState<string | null>(null);
  const [hoveredTargetAnchor, setHoveredTargetAnchor] = useState<'n' | 'e' | 's' | 'w'>('w');

  // Quick-Connect Floating Shape Palette State (draw.io style)
  const [activeDirectionalArrow, setActiveDirectionalArrow] = useState<'n' | 'e' | 's' | 'w' | null>(null);
  const [previewQuickShape, setPreviewQuickShape] = useState<QuickShapeOption | null>(null);

  // Rubberband Marquee Selection
  const [isMarqueeSelecting, setIsMarqueeSelecting] = useState(false);
  const [marqueeStart, setMarqueeStart] = useState<DiagramPoint | null>(null);
  const [marqueeCurrent, setMarqueeCurrent] = useState<DiagramPoint | null>(null);

  // Inline Label Editing
  const [editingElementId, setEditingElementId] = useState<string | null>(null);
  const [editText, setEditText] = useState('');

  // Selected single shape (excludes connectors and freehand strokes)
  const singleSelectedShape = useMemo(() => {
    if (selectedIds.length === 1) {
      const el = activePage.elements[selectedIds[0]];
      return el && el.type !== 'connector' && el.type !== 'freehand' ? el : null;
    }
    return null;
  }, [selectedIds, activePage.elements]);

  // Selected connector
  const singleSelectedConnector = useMemo(() => {
    if (selectedIds.length === 1) {
      const el = activePage.elements[selectedIds[0]];
      return el && el.type === 'connector' ? el : null;
    }
    return null;
  }, [selectedIds, activePage.elements]);

  // Update canvas container dimensions
  useEffect(() => {
    const updateSize = () => {
      if (containerRef.current) {
        setDimensions({
          width: containerRef.current.clientWidth,
          height: containerRef.current.clientHeight,
        });
      }
    };
    updateSize();
    window.addEventListener('resize', updateSize);
    return () => window.removeEventListener('resize', updateSize);
  }, []);

  // Initialize maxGraph instance
  useEffect(() => {
    if (!maxGraphContainerRef.current) return;
    try {
      const wrapper = new MaxGraphWrapper(maxGraphContainerRef.current);
      maxGraphWrapperRef.current = wrapper;
      wrapper.setCallbacks({
        onSelectionChange: (ids) => setSelectedIds(ids),
        onElementChange: (updated) => updateElement(updated.id, updated),
      });
      wrapper.syncFromElements(activePage.elements, selectedIds);
      return () => {
        wrapper.destroy();
        maxGraphWrapperRef.current = null;
      };
    } catch (e) {
      console.warn('maxGraph instance notice:', e);
    }
  }, [document.activePageIndex]);

  // Keyboard Shortcuts (Space Pan, Delete, Arrow Nudge)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const isInput = e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement;
      if (isInput) return;

      if (e.code === 'Space' && !e.repeat) {
        setIsSpacePressed(true);
      }

      // Delete selected
      if ((e.key === 'Delete' || e.key === 'Backspace') && selectedIds.length > 0) {
        removeElements(selectedIds);
      }

      // Select All
      if ((e.ctrlKey || e.metaKey) && e.key === 'a') {
        e.preventDefault();
        const allIds = Object.keys(activePage.elements);
        setSelectedIds(allIds);
      }

      // Arrow keys nudge
      if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(e.key) && selectedIds.length > 0) {
        e.preventDefault();
        const step = e.shiftKey ? 10 : 1;
        let dx = 0, dy = 0;
        if (e.key === 'ArrowLeft') dx = -step;
        if (e.key === 'ArrowRight') dx = step;
        if (e.key === 'ArrowUp') dy = -step;
        if (e.key === 'ArrowDown') dy = step;

        const updates = selectedIds.map((id) => {
          const el = activePage.elements[id];
          if (!el || el.locked || el.type === 'connector') return { id, updates: {} };
          return {
            id,
            updates: {
              bounds: {
                ...el.bounds,
                x: el.bounds.x + dx,
                y: el.bounds.y + dy,
              },
            },
          };
        });
        updateElements(updates);
      }
    };

    const handleKeyUp = (e: KeyboardEvent) => {
      if (e.code === 'Space') {
        setIsSpacePressed(false);
        setIsPanning(false);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
    };
  }, [selectedIds, activePage.elements]);

  // Helper to convert client coordinates to Canvas workspace coordinates
  const clientToCanvas = useCallback(
    (clientX: number, clientY: number): DiagramPoint => {
      if (!containerRef.current) return { x: 0, y: 0 };
      const rect = containerRef.current.getBoundingClientRect();
      return {
        x: (clientX - rect.left - viewOffset.x) / zoom,
        y: (clientY - rect.top - viewOffset.y) / zoom,
      };
    },
    [viewOffset, zoom]
  );

  // Mouse Wheel Zoom / Pan
  const handleWheel = (e: React.WheelEvent) => {
    if (e.ctrlKey || e.metaKey) {
      e.preventDefault();
      const delta = e.deltaY > 0 ? 0.9 : 1.1;
      const newZoom = Math.min(Math.max(0.1, zoom * delta), 5);
      const rect = containerRef.current?.getBoundingClientRect();
      if (rect) {
        const mouseX = e.clientX - rect.left;
        const mouseY = e.clientY - rect.top;
        const newOffsetX = mouseX - (mouseX - viewOffset.x) * (newZoom / zoom);
        const newOffsetY = mouseY - (mouseY - viewOffset.y) * (newZoom / zoom);
        setViewOffset({ x: newOffsetX, y: newOffsetY });
      }
      setZoom(newZoom);
    } else {
      setViewOffset({
        x: viewOffset.x - e.deltaX,
        y: viewOffset.y - e.deltaY,
      });
    }
  };

  // Auto-fade laser presentation trail even when cursor stops moving
  useEffect(() => {
    if (laserPoints.length === 0) return;
    const timer = window.setInterval(() => {
      const now = Date.now();
      setLaserPoints((prev) => {
        const filtered = prev.filter((p) => now - p.time < 700);
        return filtered.length === prev.length ? prev : filtered;
      });
    }, 60);
    return () => window.clearInterval(timer);
  }, [laserPoints.length > 0]);

  // Erase any freehand stroke intersecting the eraser point
  const eraseStrokesNear = useCallback(
    (canvasPos: DiagramPoint) => {
      const hitIds: string[] = [];
      Object.values(activePage.elements).forEach((el) => {
        if (el.type !== 'freehand') return;
        const radius = Math.max(14 / zoom, (el.style?.strokeWidth || 3) / 2 + 10);
        const { x, y, width, height } = el.bounds;
        if (
          canvasPos.x < x - radius ||
          canvasPos.x > x + width + radius ||
          canvasPos.y < y - radius ||
          canvasPos.y > y + height + radius
        ) {
          return;
        }
        const pts = el.points;
        if (!pts || pts.length === 0) {
          hitIds.push(el.id);
          return;
        }
        for (let i = 0; i < pts.length; i++) {
          if (Math.hypot(canvasPos.x - pts[i].x, canvasPos.y - pts[i].y) <= radius) {
            hitIds.push(el.id);
            break;
          }
        }
      });
      if (hitIds.length > 0) {
        removeElements(hitIds);
      }
    },
    [activePage.elements, zoom, removeElements]
  );

  // Canvas Mouse Down
  const handleMouseDown = (e: React.MouseEvent) => {
    // If clicking on canvas, dismiss floating menus
    setActiveDirectionalArrow(null);

    if (e.button === 1 || isSpacePressed || activeTool === 'pan') {
      setIsPanning(true);
      setPanStart({ x: e.clientX - viewOffset.x, y: e.clientY - viewOffset.y });
      return;
    }

    // Whiteboard drawing / erasing / laser tools
    if (workspaceMode === 'whiteboard' && whiteboardTool !== 'select') {
      const canvasPos = clientToCanvas(e.clientX, e.clientY);
      setSelectedIds([]);
      setEditingElementId(null);

      if (whiteboardTool === 'pen' || whiteboardTool === 'highlighter') {
        setIsFreehandDrawing(true);
        setCurrentStrokePoints([canvasPos]);
      } else if (whiteboardTool === 'eraser') {
        setIsErasing(true);
        eraseStrokesNear(canvasPos);
      } else if (whiteboardTool === 'laser') {
        setIsLaserActive(true);
        setLaserPoints((prev) => [
          ...prev.filter((p) => Date.now() - p.time < 700),
          { ...canvasPos, time: Date.now() },
        ]);
      }
      return;
    }

    // Clicked on empty canvas -> Marquee selection or deselect
    const targetTag = (e.target as HTMLElement).tagName.toLowerCase();
    if (e.target === containerRef.current || targetTag === 'svg') {
      setSelectedIds([]);
      setEditingElementId(null);

      // Start rubberband selection
      const canvasPos = clientToCanvas(e.clientX, e.clientY);
      setIsMarqueeSelecting(true);
      setMarqueeStart(canvasPos);
      setMarqueeCurrent(canvasPos);
    }
  };

  // Canvas Mouse Move
  const handleMouseMove = (e: React.MouseEvent) => {
    if (isPanning) {
      setViewOffset({
        x: e.clientX - panStart.x,
        y: e.clientY - panStart.y,
      });
      return;
    }

    const canvasPos = clientToCanvas(e.clientX, e.clientY);

    // Guard against missed mouseup when pointer left window
    if (e.buttons === 0 && (isFreehandDrawing || isErasing || isLaserActive)) {
      handleMouseUp(e);
      return;
    }

    // Whiteboard drawing, erasing & laser trail
    if (workspaceMode === 'whiteboard') {
      if (whiteboardTool === 'laser') {
        setLaserPoints((prev) => [
          ...prev.filter((p) => Date.now() - p.time < 700),
          { ...canvasPos, time: Date.now() },
        ]);
      }
      if (isErasing && whiteboardTool === 'eraser') {
        eraseStrokesNear(canvasPos);
        return;
      }
      if (isFreehandDrawing) {
        setCurrentStrokePoints((prev) => {
          const last = prev[prev.length - 1];
          if (last && Math.hypot(canvasPos.x - last.x, canvasPos.y - last.y) < 1.5) {
            return prev;
          }
          return [...prev, canvasPos];
        });
        return;
      }
    }

    // Marquee Selection dragging
    if (isMarqueeSelecting && marqueeStart) {
      setMarqueeCurrent(canvasPos);
      return;
    }

    // Connection Dragging Mode (Magnetic Docking)
    if (connectingSourceId) {
      setConnectLineEnd(canvasPos);

      // Detect if hovering over any other shape
      let foundTargetId: string | null = null;
      let targetAnchor: 'n' | 'e' | 's' | 'w' = 'w';

      const shapes = Object.values(activePage.elements).filter(
        (el) => el.type !== 'connector' && el.id !== connectingSourceId
      );

      for (const shape of shapes) {
        const { x, y, width, height } = shape.bounds;
        const padding = 20; // Magnetic detection radius
        if (
          canvasPos.x >= x - padding &&
          canvasPos.x <= x + width + padding &&
          canvasPos.y >= y - padding &&
          canvasPos.y <= y + height + padding
        ) {
          foundTargetId = shape.id;
          const closest = SvgRenderer.getClosestAnchor(canvasPos, shape.bounds);
          targetAnchor = closest.anchor;
          break;
        }
      }

      setHoveredTargetShapeId(foundTargetId);
      setHoveredTargetAnchor(targetAnchor);
      return;
    }

    // Shape Dragging with Smart Alignment Guides
    if (isDraggingShape && selectedIds.length > 0) {
      let dx = (e.clientX - dragStartPos.x) / zoom;
      let dy = (e.clientY - dragStartPos.y) / zoom;

      // Smart Alignment Guides
      const guides: AlignmentGuide[] = [];
      if (selectedIds.length === 1) {
        const shape = activePage.elements[selectedIds[0]];
        if (shape && shape.type !== 'connector') {
          const currentB = {
            left: shape.bounds.x + dx,
            centerX: shape.bounds.x + dx + shape.bounds.width / 2,
            right: shape.bounds.x + dx + shape.bounds.width,
            top: shape.bounds.y + dy,
            centerY: shape.bounds.y + dy + shape.bounds.height / 2,
            bottom: shape.bounds.y + dy + shape.bounds.height,
          };

          const snapThreshold = 5;
          const otherShapes = Object.values(activePage.elements).filter(
            (el) => el.type !== 'connector' && el.id !== shape.id
          );

          for (const other of otherShapes) {
            const oB = {
              left: other.bounds.x,
              centerX: other.bounds.x + other.bounds.width / 2,
              right: other.bounds.x + other.bounds.width,
              top: other.bounds.y,
              centerY: other.bounds.y + other.bounds.height / 2,
              bottom: other.bounds.y + other.bounds.height,
            };

            // Vertical snaps (X coordinate)
            if (Math.abs(currentB.left - oB.left) < snapThreshold) {
              dx += oB.left - currentB.left;
              guides.push({ type: 'x', pos: oB.left });
            } else if (Math.abs(currentB.centerX - oB.centerX) < snapThreshold) {
              dx += oB.centerX - currentB.centerX;
              guides.push({ type: 'x', pos: oB.centerX });
            } else if (Math.abs(currentB.right - oB.right) < snapThreshold) {
              dx += oB.right - currentB.right;
              guides.push({ type: 'x', pos: oB.right });
            }

            // Horizontal snaps (Y coordinate)
            if (Math.abs(currentB.top - oB.top) < snapThreshold) {
              dy += oB.top - currentB.top;
              guides.push({ type: 'y', pos: oB.top });
            } else if (Math.abs(currentB.centerY - oB.centerY) < snapThreshold) {
              dy += oB.centerY - currentB.centerY;
              guides.push({ type: 'y', pos: oB.centerY });
            } else if (Math.abs(currentB.bottom - oB.bottom) < snapThreshold) {
              dy += oB.bottom - currentB.bottom;
              guides.push({ type: 'y', pos: oB.bottom });
            }
          }
        }
      }

      setActiveGuides(guides);
      setDragStartPos({ x: e.clientX, y: e.clientY });

      const updates = selectedIds.map((id) => {
        const el = activePage.elements[id];
        if (!el || el.locked) return { id, updates: {} };
        if (el.type === 'freehand' && el.points) {
          const movedPoints = el.points.map((pt) => ({ x: pt.x + dx, y: pt.y + dy }));
          const minX = Math.min(...movedPoints.map((pt) => pt.x));
          const minY = Math.min(...movedPoints.map((pt) => pt.y));
          const maxX = Math.max(...movedPoints.map((pt) => pt.x));
          const maxY = Math.max(...movedPoints.map((pt) => pt.y));
          return {
            id,
            updates: {
              bounds: {
                x: Math.round(minX),
                y: Math.round(minY),
                width: Math.max(4, Math.round(maxX - minX)),
                height: Math.max(4, Math.round(maxY - minY)),
              },
              points: movedPoints,
              svgPath: pointsToSvgPath(movedPoints),
            },
          };
        }
        return {
          id,
          updates: {
            bounds: {
              ...el.bounds,
              x: Math.round(el.bounds.x + dx),
              y: Math.round(el.bounds.y + dy),
            },
          },
        };
      });
      updateElements(updates);
      return;
    }

    // Resizing Handle Dragging
    if (resizingHandle && singleSelectedShape) {
      const dx = (e.clientX - dragStartPos.x) / zoom;
      const dy = (e.clientY - dragStartPos.y) / zoom;
      setDragStartPos({ x: e.clientX, y: e.clientY });

      let { x, y, width, height } = singleSelectedShape.bounds;

      if (resizingHandle.includes('e')) width = Math.max(20, width + dx);
      if (resizingHandle.includes('s')) height = Math.max(20, height + dy);
      if (resizingHandle.includes('w')) {
        const newW = Math.max(20, width - dx);
        x += width - newW;
        width = newW;
      }
      if (resizingHandle.includes('n')) {
        const newH = Math.max(20, height - dy);
        y += height - newH;
        height = newH;
      }

      updateElement(singleSelectedShape.id, {
        bounds: { x: Math.round(x), y: Math.round(y), width: Math.round(width), height: Math.round(height) },
      });
      return;
    }

    // Rotation Dragging
    if (isRotating && singleSelectedShape) {
      const centerX = singleSelectedShape.bounds.x + singleSelectedShape.bounds.width / 2;
      const centerY = singleSelectedShape.bounds.y + singleSelectedShape.bounds.height / 2;
      const rad = Math.atan2(canvasPos.y - centerY, canvasPos.x - centerX);
      let deg = Math.round((rad * 180) / Math.PI) + 90;
      if (deg < 0) deg += 360;
      // Snap to 15-degree increments when shift key is held
      if (e.shiftKey) {
        deg = Math.round(deg / 15) * 15;
      }
      updateElement(singleSelectedShape.id, {
        style: { ...singleSelectedShape.style, rotation: deg % 360 },
      });
      return;
    }

    // Corner Radius Dragging
    if (isAdjustingRadius && singleSelectedShape) {
      const rightEdge = singleSelectedShape.bounds.x + singleSelectedShape.bounds.width;
      const offset = Math.max(0, Math.min(40, rightEdge - canvasPos.x));
      updateElement(singleSelectedShape.id, {
        style: { ...singleSelectedShape.style, rounded: true, cornerRadius: Math.round(offset) },
      });
      return;
    }
  };

  // Canvas Mouse Up
  const handleMouseUp = (e: React.MouseEvent) => {
    setIsPanning(false);
    setIsDraggingShape(false);
    setResizingHandle(null);
    setIsRotating(false);
    setIsAdjustingRadius(false);
    setActiveGuides([]);
    setIsErasing(false);
    setIsLaserActive(false);

    // Finalize Freehand stroke
    if (isFreehandDrawing && currentStrokePoints.length > 0) {
      const d = pointsToSvgPath(currentStrokePoints);
      const minX = Math.min(...currentStrokePoints.map((p) => p.x));
      const minY = Math.min(...currentStrokePoints.map((p) => p.y));
      const maxX = Math.max(...currentStrokePoints.map((p) => p.x));
      const maxY = Math.max(...currentStrokePoints.map((p) => p.y));

      const newId = 'stroke-' + Math.random().toString(36).substring(2, 9);
      addElement({
        id: newId,
        type: 'freehand',
        label: '',
        bounds: {
          x: Math.round(minX),
          y: Math.round(minY),
          width: Math.max(4, Math.round(maxX - minX)),
          height: Math.max(4, Math.round(maxY - minY)),
        },
        svgPath: d,
        points: currentStrokePoints,
        style: {
          strokeColor: penColor,
          strokeWidth: whiteboardTool === 'highlighter' ? 14 : penWidth,
          opacity: whiteboardTool === 'highlighter' ? 0.35 : 1,
        },
        layerId: activePage.activeLayerId,
      });

      // Keep canvas clean after sketching so strokes don't stay wrapped in a selection box
      setSelectedIds([]);
      setIsFreehandDrawing(false);
      setCurrentStrokePoints([]);
      return;
    }

    // Complete Rubberband Selection
    if (isMarqueeSelecting && marqueeStart && marqueeCurrent) {
      const minX = Math.min(marqueeStart.x, marqueeCurrent.x);
      const maxX = Math.max(marqueeStart.x, marqueeCurrent.x);
      const minY = Math.min(marqueeStart.y, marqueeCurrent.y);
      const maxY = Math.max(marqueeStart.y, marqueeCurrent.y);

      if (maxX - minX > 5 || maxY - minY > 5) {
        const selected: string[] = [];
        Object.values(activePage.elements).forEach((el) => {
          if (el.type !== 'connector') {
            const { x, y, width, height } = el.bounds;
            if (x < maxX && x + width > minX && y < maxY && y + height > minY) {
              selected.push(el.id);
            }
          }
        });
        setSelectedIds(selected);
      }
      setIsMarqueeSelecting(false);
      setMarqueeStart(null);
      setMarqueeCurrent(null);
      return;
    }

    // Complete Magnetic Connection
    if (connectingSourceId) {
      if (hoveredTargetShapeId && hoveredTargetShapeId !== connectingSourceId) {
        const newConnId = 'conn-' + Math.random().toString(36).substring(2, 9);
        const newConnector: DiagramElement = {
          id: newConnId,
          type: 'connector',
          label: '',
          bounds: { x: 0, y: 0, width: 0, height: 0 },
          sourceId: connectingSourceId,
          targetId: hoveredTargetShapeId,
          style: {
            strokeColor: '#3b82f6',
            strokeWidth: 2,
            edgeStyle: 'orthogonal',
          },
          layerId: activePage.activeLayerId,
        };

        addElement(newConnector);
        setSelectedIds([newConnId]);
      }

      setConnectingSourceId(null);
      setConnectLineEnd(null);
      setHoveredTargetShapeId(null);
    }
  };

  // Drag and Drop from Sidebar
  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'copy';
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    const dataStr = e.dataTransfer.getData('application/vc-draw-shape');
    if (!dataStr) return;

    try {
      const item = JSON.parse(dataStr);
      const canvasPos = clientToCanvas(e.clientX, e.clientY);

      const newId = 'elem-' + Math.random().toString(36).substring(2, 9);
      const newElement: DiagramElement = {
        id: newId,
        type: 'shape',
        shapeType: item.shapeType || 'rectangle',
        label: item.defaultLabel || item.name || '',
        bounds: {
          x: Math.round(canvasPos.x - (item.defaultWidth || 120) / 2),
          y: Math.round(canvasPos.y - (item.defaultHeight || 60) / 2),
          width: item.defaultWidth || 120,
          height: item.defaultHeight || 60,
        },
        style: item.defaultStyle || {
          fillColor: '#eff6ff',
          strokeColor: '#3b82f6',
          strokeWidth: 2,
          rounded: item.shapeType === 'rounded',
        },
        layerId: activePage.activeLayerId,
      };

      addElement(newElement);
      setSelectedIds([newId]);
    } catch (err) {
      console.error('Failed to parse dropped shape item:', err);
    }
  };

  // Shape mouse down
  const handleShapeMouseDown = (e: React.MouseEvent, id: string) => {
    // When using whiteboard drawing/erasing/laser tools, allow drawing directly over shapes
    if (workspaceMode === 'whiteboard' && whiteboardTool !== 'select') {
      return;
    }
    e.stopPropagation();
    if (e.shiftKey) {
      if (selectedIds.includes(id)) {
        setSelectedIds(selectedIds.filter((sid) => sid !== id));
      } else {
        setSelectedIds([...selectedIds, id]);
      }
    } else {
      if (!selectedIds.includes(id)) {
        setSelectedIds([id]);
      }
    }
    setIsDraggingShape(true);
    setDragStartPos({ x: e.clientX, y: e.clientY });
  };

  // Double click for inline text editing
  const handleShapeDoubleClick = (e: React.MouseEvent, el: DiagramElement) => {
    if (workspaceMode === 'whiteboard' && whiteboardTool !== 'select') {
      return;
    }
    e.stopPropagation();
    setEditingElementId(el.id);
    setEditText(el.label);
  };

  const finishInlineEdit = () => {
    if (editingElementId) {
      updateElement(editingElementId, { label: editText });
      setEditingElementId(null);
    }
  };

  // Start connection drag from an anchor or directional arrow
  const startConnectingFrom = (e: React.MouseEvent, sourceId: string, anchor: 'n' | 'e' | 's' | 'w') => {
    e.stopPropagation();
    e.preventDefault();
    setConnectingSourceId(sourceId);
    setConnectingSourceAnchor(anchor);
    const canvasPos = clientToCanvas(e.clientX, e.clientY);
    setConnectLineEnd(canvasPos);
  };

  // Quick Spawn a connected shape (draw.io signature feature!)
  const handleQuickSpawn = (dir: 'n' | 'e' | 's' | 'w', option: QuickShapeOption) => {
    if (!singleSelectedShape) return;
    const b = singleSelectedShape.bounds;
    const spacing = 80;

    let newX = b.x;
    let newY = b.y;

    if (dir === 'e') {
      newX = b.x + b.width + spacing;
      newY = b.y + (b.height - option.height) / 2;
    } else if (dir === 'w') {
      newX = b.x - option.width - spacing;
      newY = b.y + (b.height - option.height) / 2;
    } else if (dir === 's') {
      newX = b.x + (b.width - option.width) / 2;
      newY = b.y + b.height + spacing;
    } else if (dir === 'n') {
      newX = b.x + (b.width - option.width) / 2;
      newY = b.y - option.height - spacing;
    }

    const newShapeId = 'elem-' + Math.random().toString(36).substring(2, 9);
    const newShape: DiagramElement = {
      id: newShapeId,
      type: 'shape',
      shapeType: option.type,
      label: option.label,
      bounds: {
        x: Math.round(newX),
        y: Math.round(newY),
        width: option.width,
        height: option.height,
      },
      style: option.style,
      layerId: activePage.activeLayerId,
    };

    const newConnectorId = 'conn-' + Math.random().toString(36).substring(2, 9);
    const newConnector: DiagramElement = {
      id: newConnectorId,
      type: 'connector',
      label: '',
      bounds: { x: 0, y: 0, width: 0, height: 0 },
      sourceId: singleSelectedShape.id,
      targetId: newShapeId,
      style: {
        strokeColor: '#3b82f6',
        strokeWidth: 2,
        edgeStyle: 'orthogonal',
      },
      layerId: activePage.activeLayerId,
    };

    // Atomically create both shape and connector and set focus
    addElements([newShape, newConnector], newShapeId);
    setActiveDirectionalArrow(null);
  };

  return (
    <div className="flex-1 flex flex-col relative overflow-hidden bg-slate-200 dark:bg-slate-950">
      {/* Top Ruler */}
      {showRulers && (
        <div className="flex">
          <div className="w-5 h-5 bg-slate-200 dark:bg-slate-800 border-r border-b border-slate-300 dark:border-slate-700" />
          <Ruler orientation="horizontal" zoom={zoom} offset={viewOffset.x} length={dimensions.width} />
        </div>
      )}

      <div className="flex-1 flex relative overflow-hidden">
        {/* Left Ruler */}
        {showRulers && (
          <Ruler orientation="vertical" zoom={zoom} offset={viewOffset.y} length={dimensions.height} />
        )}

        {/* Central Viewport Canvas */}
        <div
          ref={containerRef}
          className={`flex-1 relative overflow-hidden select-none ${
            isPanning || isSpacePressed || activeTool === 'pan'
              ? 'cursor-grab active:cursor-grabbing'
              : workspaceMode === 'whiteboard' &&
                  (whiteboardTool === 'pen' || whiteboardTool === 'highlighter' || whiteboardTool === 'laser')
                ? 'cursor-crosshair'
                : workspaceMode === 'whiteboard' && whiteboardTool === 'eraser'
                  ? 'cursor-cell'
                  : 'cursor-default'
          } ${showGrid ? 'canvas-grid-dots' : ''}`}
          style={{ backgroundColor: backgroundColor || '#ffffff' }}
          onWheel={handleWheel}
          onMouseDown={handleMouseDown}
          onMouseMove={handleMouseMove}
          onMouseUp={handleMouseUp}
          onDragOver={handleDragOver}
          onDrop={handleDrop}
        >
          {/* MaxGraph DOM mount */}
          <div
            ref={maxGraphContainerRef}
            className="absolute inset-0 maxgraph-container pointer-events-none opacity-0"
            tabIndex={0}
          />

          {/* Interactive SVG Diagram Layer */}
          <svg
            className="absolute inset-0 w-full h-full overflow-visible"
            style={{
              transform: `translate(${viewOffset.x}px, ${viewOffset.y}px) scale(${zoom})`,
              transformOrigin: '0 0',
            }}
          >
            <defs>
              {/* High-visibility Arrowhead Marker fallback */}
              <marker
                id="marker-arrow"
                viewBox="0 0 10 10"
                refX="9"
                refY="5"
                markerWidth="7"
                markerHeight="7"
                orient="auto-start-reverse"
              >
                <path d="M 0 1.5 L 9 5 L 0 8.5 z" fill="#3b82f6" />
              </marker>

              {/* Glowing filter for magnetic shape snap target */}
              <filter id="magnetic-glow" x="-30%" y="-30%" width="160%" height="160%">
                <feDropShadow dx="0" dy="0" stdDeviation="5" floodColor="#3b82f6" floodOpacity="0.8" />
              </filter>
            </defs>

            {/* 1. RENDER CONNECTORS (Lines pass cleanly behind shapes) */}
            {Object.values(activePage.elements)
              .filter((el) => el.type === 'connector')
              .map((conn) => {
                const src = conn.sourceId ? activePage.elements[conn.sourceId] : null;
                const tgt = conn.targetId ? activePage.elements[conn.targetId] : null;
                if (!src || !tgt) return null;

                const s = (conn.style || {}) as ConnectorStyle;
                const route = SvgRenderer.computeConnectorRoute(src, tgt, s);
                const isSelected = selectedIds.includes(conn.id);
                const stroke = isSelected ? '#2563eb' : s.strokeColor || '#3b82f6';
                const strokeWidth = s.strokeWidth || 2;

                return (
                  <g
                    key={conn.id}
                    onClick={(e) => {
                      e.stopPropagation();
                      setSelectedIds([conn.id]);
                    }}
                    className="group cursor-pointer"
                  >
                    {/* Invisible fat hit-area for easy clicking */}
                    <path d={route.d} fill="none" stroke="transparent" strokeWidth="18" />

                    {/* Selected Halo */}
                    {isSelected && (
                      <path d={route.d} fill="none" stroke="#60a5fa" strokeWidth={strokeWidth + 6} strokeOpacity="0.4" />
                    )}

                    {/* Visible Connector Line */}
                    <path
                      d={route.d}
                      fill="none"
                      stroke={stroke}
                      strokeWidth={strokeWidth}
                      strokeDasharray={s.strokePattern === 'dashed' ? '5 5' : undefined}
                      className="transition-colors group-hover:stroke-blue-500"
                    />

                    {/* Solid Vector Arrowhead (Docked exactly at target shape border) */}
                    <polygon
                      points={route.arrowHeadPoints}
                      fill={stroke}
                      stroke={stroke}
                      strokeWidth="1"
                    />

                    {/* Midpoint Waypoint Handle when selected */}
                    {isSelected && (
                      <circle cx={route.midX} cy={route.midY} r="5" fill="#ffffff" stroke="#2563eb" strokeWidth="2" className="cursor-move" />
                    )}

                    {/* Connector Label with Opaque Badge (Prevents line crossing through text!) */}
                    {conn.label && (() => {
                      const labelW = Math.max(36, conn.label.length * 7.5 + 16);
                      const labelH = 20;
                      const lx = route.midX - labelW / 2;
                      const ly = route.midY - labelH / 2;

                      return (
                        <g transform={`translate(${lx}, ${ly})`}>
                          <rect
                            x="0"
                            y="0"
                            width={labelW}
                            height={labelH}
                            rx="4"
                            fill="#ffffff"
                            stroke="#cbd5e1"
                            strokeWidth="1"
                            className="shadow-sm"
                          />
                          <text
                            x={labelW / 2}
                            y="14"
                            fontFamily="sans-serif"
                            fontSize="11"
                            fill="#1e293b"
                            fontWeight="500"
                            textAnchor="middle"
                            className="pointer-events-none select-none"
                          >
                            {conn.label}
                          </text>
                        </g>
                      );
                    })()}
                  </g>
                );
              })}

            {/* 2. RENDER FREEHAND STROKES & WHITEBOARD INK */}
            {Object.values(activePage.elements)
              .filter((el) => el.type === 'freehand')
              .map((el) => {
                const isSelected = selectedIds.includes(el.id);
                const s = el.style || {};
                const strokeColor = s.strokeColor || '#2563eb';
                const strokeWidth = s.strokeWidth || 3;
                return (
                  <g
                    key={el.id}
                    onMouseDown={(e) => {
                      if (workspaceMode === 'whiteboard' && whiteboardTool !== 'select') {
                        return;
                      }
                      handleShapeMouseDown(e, el.id);
                    }}
                    className={
                      workspaceMode === 'whiteboard' && whiteboardTool !== 'select'
                        ? ''
                        : 'cursor-move'
                    }
                  >
                    {/* Wide invisible hit target for easy selection & erasing */}
                    <path
                      d={el.svgPath || ''}
                      fill="none"
                      stroke="transparent"
                      strokeWidth={Math.max(16, strokeWidth + 12)}
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                    <path
                      d={el.svgPath || ''}
                      fill="none"
                      stroke={strokeColor}
                      strokeWidth={strokeWidth}
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      opacity={s.opacity ?? 1}
                      className={
                        workspaceMode === 'whiteboard' && whiteboardTool === 'eraser'
                          ? 'hover:stroke-red-500'
                          : ''
                      }
                    />
                    {isSelected && (
                      <>
                        <path
                          d={el.svgPath || ''}
                          fill="none"
                          stroke="#60a5fa"
                          strokeWidth={strokeWidth + 6}
                          strokeOpacity="0.4"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          className="pointer-events-none"
                        />
                        <rect
                          x={el.bounds.x - 4}
                          y={el.bounds.y - 4}
                          width={el.bounds.width + 8}
                          height={el.bounds.height + 8}
                          fill="none"
                          stroke="#3b82f6"
                          strokeWidth="1.25"
                          strokeDasharray="3 3"
                          className="pointer-events-none"
                        />
                      </>
                    )}
                  </g>
                );
              })}

            {/* Live in-progress freehand stroke */}
            {isFreehandDrawing && currentStrokePoints.length > 0 && (
              <path
                d={pointsToSvgPath(currentStrokePoints)}
                fill="none"
                stroke={penColor}
                strokeWidth={whiteboardTool === 'highlighter' ? 14 : penWidth}
                strokeLinecap="round"
                strokeLinejoin="round"
                opacity={whiteboardTool === 'highlighter' ? 0.35 : 1}
              />
            )}

            {/* Laser presentation trail */}
            {laserPoints.length > 1 && (
              <path
                d={pointsToSvgPath(laserPoints)}
                fill="none"
                stroke="#f43f5e"
                strokeWidth="5"
                strokeLinecap="round"
                strokeLinejoin="round"
                filter="url(#magnetic-glow)"
              />
            )}

            {/* 3. RENDER LIVE CONNECTION LINE IN PROGRESS */}
            {connectingSourceId && connectLineEnd && (() => {
              const src = activePage.elements[connectingSourceId];
              if (!src) return null;
              const anchors = SvgRenderer.getShapeAnchors(src.bounds);
              const startPoint = anchors[connectingSourceAnchor] || anchors.e;

              // Orthogonal preview line
              const mx = (startPoint.x + connectLineEnd.x) / 2;
              const pathD = `M ${startPoint.x} ${startPoint.y} L ${mx} ${startPoint.y} L ${mx} ${connectLineEnd.y} L ${connectLineEnd.x} ${connectLineEnd.y}`;

              return (
                <g>
                  <path
                    d={pathD}
                    fill="none"
                    stroke="#2563eb"
                    strokeWidth="2.5"
                    strokeDasharray="5 3"
                    markerEnd="url(#marker-arrow)"
                  />
                  <circle cx={startPoint.x} cy={startPoint.y} r="5" fill="#2563eb" />
                </g>
              );
            })()}

            {/* 3. RENDER SHAPES */}
            {Object.values(activePage.elements)
              .filter((el) => el.type !== 'connector' && el.type !== 'freehand')
              .map((el) => {
                const { x, y, width: w, height: h } = el.bounds;
                const isSelected = selectedIds.includes(el.id);
                const isTargetHovered = hoveredTargetShapeId === el.id;
                const s = el.style || {};
                const fill = s.fillColor || '#eff6ff';
                const stroke = s.strokeColor || '#3b82f6';
                const strokeWidth = s.strokeWidth ?? 2;
                const rx = s.rounded ? (s.cornerRadius ?? 10) : 0;
                const fontColor = s.fontColor || '#1e293b';
                const fontSize = s.fontSize || 13;
                const rotation = s.rotation || 0;
                const anchors = SvgRenderer.getShapeAnchors(el.bounds);

                return (
                  <g
                    key={el.id}
                    transform={rotation ? `rotate(${rotation} ${x + w / 2} ${y + h / 2})` : undefined}
                    className="cursor-move group"
                    onMouseDown={(e) => handleShapeMouseDown(e, el.id)}
                    onDoubleClick={(e) => handleShapeDoubleClick(e, el)}
                  >
                    {/* Magnetic Snapping Halo when being connected to */}
                    {isTargetHovered && (
                      <rect
                        x={x - 6}
                        y={y - 6}
                        width={w + 12}
                        height={h + 12}
                        rx={rx + 4}
                        fill="none"
                        stroke="#06b6d4"
                        strokeWidth="3"
                        strokeDasharray="4 4"
                        filter="url(#magnetic-glow)"
                      />
                    )}

                    {/* Shape Geometries */}
                    {el.shapeType === 'ellipse' || el.shapeType === 'circle' ? (
                      <ellipse
                        cx={x + w / 2}
                        cy={y + h / 2}
                        rx={w / 2}
                        ry={h / 2}
                        fill={fill}
                        stroke={stroke}
                        strokeWidth={strokeWidth}
                        filter={s.shadow ? 'drop-shadow(0 4px 6px rgba(0,0,0,0.1))' : undefined}
                      />
                    ) : el.shapeType === 'diamond' ? (
                      <polygon
                        points={`${x + w / 2},${y} ${x + w},${y + h / 2} ${x + w / 2},${y + h} ${x},${y + h / 2}`}
                        fill={fill}
                        stroke={stroke}
                        strokeWidth={strokeWidth}
                        filter={s.shadow ? 'drop-shadow(0 4px 6px rgba(0,0,0,0.1))' : undefined}
                      />
                    ) : el.shapeType === 'triangle' ? (
                      <polygon
                        points={`${x + w / 2},${y} ${x + w},${y + h} ${x},${y + h}`}
                        fill={fill}
                        stroke={stroke}
                        strokeWidth={strokeWidth}
                        filter={s.shadow ? 'drop-shadow(0 4px 6px rgba(0,0,0,0.1))' : undefined}
                      />
                    ) : el.shapeType === 'cylinder' || el.shapeType === 'database' ? (
                      <g>
                        <path
                          d={`M ${x} ${y + 10} L ${x} ${y + h - 10} A ${w / 2} 10 0 0 0 ${x + w} ${y + h - 10} L ${x + w} ${y + 10} Z`}
                          fill={fill}
                          stroke={stroke}
                          strokeWidth={strokeWidth}
                        />
                        <ellipse cx={x + w / 2} cy={y + 10} rx={w / 2} ry={10} fill={fill} stroke={stroke} strokeWidth={strokeWidth} />
                        <ellipse cx={x + w / 2} cy={y + h - 10} rx={w / 2} ry={10} fill="none" stroke={stroke} strokeWidth={strokeWidth} />
                      </g>
                    ) : el.shapeType === 'cloud' ? (
                      <path
                        d={`M ${x + w * 0.25} ${y + h * 0.75} A ${w * 0.2} ${h * 0.25} 0 0 1 ${x + w * 0.2} ${y + h * 0.4} A ${w * 0.25} ${h * 0.3} 0 0 1 ${x + w * 0.55} ${y + h * 0.25} A ${w * 0.3} ${h * 0.3} 0 0 1 ${x + w * 0.85} ${y + h * 0.45} A ${w * 0.2} ${h * 0.25} 0 0 1 ${x + w * 0.8} ${y + h * 0.75} Z`}
                        fill={fill}
                        stroke={stroke}
                        strokeWidth={strokeWidth}
                      />
                    ) : el.shapeType === 'document' ? (
                      <path
                        d={`M ${x} ${y} L ${x + w} ${y} L ${x + w} ${y + h - 10} Q ${x + w * 0.75} ${y + h} ${x + w * 0.5} ${y + h - 10} T ${x} ${y + h - 10} Z`}
                        fill={fill}
                        stroke={stroke}
                        strokeWidth={strokeWidth}
                      />
                    ) : el.shapeType === 'hexagon' ? (
                      <polygon
                        points={`${x + w * 0.2},${y} ${x + w * 0.8},${y} ${x + w},${y + h / 2} ${x + w * 0.8},${y + h} ${x + w * 0.2},${y + h} ${x},${y + h / 2}`}
                        fill={fill}
                        stroke={stroke}
                        strokeWidth={strokeWidth}
                      />
                    ) : (
                      <rect
                        x={x}
                        y={y}
                        width={w}
                        height={h}
                        rx={rx}
                        fill={fill}
                        stroke={stroke}
                        strokeWidth={strokeWidth}
                        strokeDasharray={s.strokePattern === 'dashed' ? '5 5' : undefined}
                        filter={s.shadow ? 'drop-shadow(0 4px 6px rgba(0,0,0,0.1))' : undefined}
                      />
                    )}

                    {/* Shape Text Label */}
                    {editingElementId !== el.id && el.label && (
                      <text
                        x={x + w / 2}
                        y={y + h / 2 + 4}
                        fontFamily={s.fontFamily || 'Inter, system-ui, sans-serif'}
                        fontSize={fontSize}
                        fontWeight={s.fontStyle?.bold ? 'bold' : 'normal'}
                        fontStyle={s.fontStyle?.italic ? 'italic' : 'normal'}
                        fill={fontColor}
                        textAnchor="middle"
                        className="pointer-events-none select-none"
                      >
                        {el.label.split('\n').map((line, idx, arr) => (
                          <tspan
                            key={idx}
                            x={x + w / 2}
                            dy={idx === 0 ? `-${(arr.length - 1) * 0.6}em` : '1.2em'}
                          >
                            {line}
                          </tspan>
                        ))}
                      </text>
                    )}

                    {/* SELECTION OVERLAY & DRAW.IO INTERACTION HANDLES */}
                    {isSelected && (
                      <g>
                        {/* Blue Selection Outline */}
                        <rect
                          x={x - 2}
                          y={y - 2}
                          width={w + 4}
                          height={h + 4}
                          rx={rx ? rx + 2 : 0}
                          fill="none"
                          stroke="#3b82f6"
                          strokeWidth="1.5"
                          strokeDasharray="3 3"
                        />

                        {/* 8 Circular Resize Handles (matching draw.io screenshot) */}
                        {[
                          { pos: 'nw', hx: x, hy: y },
                          { pos: 'n', hx: x + w / 2, hy: y },
                          { pos: 'ne', hx: x + w, hy: y },
                          { pos: 'e', hx: x + w, hy: y + h / 2 },
                          { pos: 'se', hx: x + w, hy: y + h },
                          { pos: 's', hx: x + w / 2, hy: y + h },
                          { pos: 'sw', hx: x, hy: y + h },
                          { pos: 'w', hx: x, hy: y + h / 2 },
                        ].map(({ pos, hx, hy }) => (
                          <circle
                            key={pos}
                            cx={hx}
                            cy={hy}
                            r="4.5"
                            fill="#ffffff"
                            stroke="#3b82f6"
                            strokeWidth="2"
                            className={`cursor-${pos}-resize hover:scale-125 transition-transform`}
                            onMouseDown={(e) => {
                              e.stopPropagation();
                              setResizingHandle(pos);
                              setDragStartPos({ x: e.clientX, y: e.clientY });
                            }}
                          />
                        ))}

                        {/* Rotation Handle with circular curved arrow (at top-right above shape) */}
                        <g
                          transform={`translate(${x + w + 14}, ${y - 14})`}
                          className="cursor-alias group/rot"
                          onMouseDown={(e) => {
                            e.stopPropagation();
                            setIsRotating(true);
                          }}
                        >
                          <circle cx="0" cy="0" r="9" fill="#ffffff" stroke="#3b82f6" strokeWidth="1.5" className="group-hover/rot:scale-110 shadow-sm" />
                          <path
                            d="M -3 -1 A 4 4 0 1 1 3 2 M 1 4 L 3 2 L 3 -1"
                            fill="none"
                            stroke="#3b82f6"
                            strokeWidth="1.5"
                            strokeLinecap="round"
                          />
                        </g>

                        {/* Orange Diamond Corner-Radius Handle (for rounded shapes, matching draw.io screenshot) */}
                        {(s.rounded || el.shapeType === 'rounded') && (
                          <g
                            transform={`translate(${x + w - 16}, ${y + 12})`}
                            className="cursor-ew-resize"
                            onMouseDown={(e) => {
                              e.stopPropagation();
                              setIsAdjustingRadius(true);
                            }}
                          >
                            <title>Adjust Corner Radius</title>
                            <polygon points="0,-5 5,0 0,5 -5,0" fill="#f97316" stroke="#ffffff" strokeWidth="1" className="hover:scale-125 transition-transform shadow" />
                          </g>
                        )}

                        {/* 4 DIRECTIONAL QUICK-CONNECT ARROWS (North, East, South, West) */}
                        {[
                          { dir: 'n' as const, ax: x + w / 2, ay: y - 18, rot: -90 },
                          { dir: 'e' as const, ax: x + w + 18, ay: y + h / 2, rot: 0 },
                          { dir: 's' as const, ax: x + w / 2, ay: y + h + 18, rot: 90 },
                          { dir: 'w' as const, ax: x - 18, ay: y + h / 2, rot: 180 },
                        ].map(({ dir, ax, ay, rot }) => {
                          const isArrowActive = activeDirectionalArrow === dir;

                          return (
                            <g
                              key={dir}
                              transform={`translate(${ax}, ${ay})`}
                              className="cursor-pointer group/dir"
                              onMouseDown={(e) => {
                                // If dragged, start drawing a connection line!
                                startConnectingFrom(e, el.id, dir);
                              }}
                              onClick={(e) => {
                                e.stopPropagation();
                                setActiveDirectionalArrow(isArrowActive ? null : dir);
                              }}
                            >
                              {/* Glowing background hit area */}
                              <circle cx="0" cy="0" r="12" fill={isArrowActive ? '#dbeafe' : 'transparent'} className="group-hover/dir:fill-blue-100 dark:group-hover/dir:fill-blue-950 transition-colors" />

                              {/* Directional Arrow Chevron */}
                              <path
                                d="M -4 -6 L 3 0 L -4 6"
                                transform={`rotate(${rot})`}
                                fill="none"
                                stroke="#3b82f6"
                                strokeWidth="2.5"
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                className="group-hover/dir:stroke-blue-700 transition-colors"
                              />
                            </g>
                          );
                        })}
                      </g>
                    )}

                    {/* Magnetic Anchor points visible on hover or during connecting */}
                    {(connectingSourceId !== null || isSelected) && (
                      <g>
                        {[
                          { pos: 'n' as const, ax: anchors.n.x, ay: anchors.n.y },
                          { pos: 'e' as const, ax: anchors.e.x, ay: anchors.e.y },
                          { pos: 's' as const, ax: anchors.s.x, ay: anchors.s.y },
                          { pos: 'w' as const, ax: anchors.w.x, ay: anchors.w.y },
                        ].map(({ pos, ax, ay }) => {
                          const isAnchorHovered = isTargetHovered && hoveredTargetAnchor === pos;
                          return (
                            <circle
                              key={pos}
                              cx={ax}
                              cy={ay}
                              r={isAnchorHovered ? 6 : 4}
                              fill={isAnchorHovered ? '#06b6d4' : '#3b82f6'}
                              stroke="#ffffff"
                              strokeWidth="1.5"
                              className="transition-all"
                            />
                          );
                        })}
                      </g>
                    )}
                  </g>
                );
              })}

            {/* 4. SMART ALIGNMENT GUIDES (Dashed pink lines across canvas) */}
            {activeGuides.map((guide, idx) => (
              <line
                key={idx}
                x1={guide.type === 'x' ? guide.pos : -10000}
                y1={guide.type === 'y' ? guide.pos : -10000}
                x2={guide.type === 'x' ? guide.pos : 10000}
                y2={guide.type === 'y' ? guide.pos : 10000}
                stroke="#ec4899"
                strokeWidth="1.5"
                strokeDasharray="4 4"
              />
            ))}

            {/* 5. RUBBERBAND SELECTION MARQUEE */}
            {isMarqueeSelecting && marqueeStart && marqueeCurrent && (() => {
              const mx = Math.min(marqueeStart.x, marqueeCurrent.x);
              const my = Math.min(marqueeStart.y, marqueeCurrent.y);
              const mw = Math.abs(marqueeStart.x - marqueeCurrent.x);
              const mh = Math.abs(marqueeStart.y - marqueeCurrent.y);
              return (
                <rect
                  x={mx}
                  y={my}
                  width={mw}
                  height={mh}
                  fill="rgba(59, 130, 246, 0.12)"
                  stroke="#3b82f6"
                  strokeWidth="1.5"
                  strokeDasharray="4 4"
                />
              );
            })()}
          </svg>

          {/* 6. DRAW.IO QUICK-SPAWN FLOATING PALETTE (Appears next to directional arrow) */}
          {singleSelectedShape && activeDirectionalArrow && (() => {
            const b = singleSelectedShape.bounds;
            const anchors = SvgRenderer.getShapeAnchors(b);
            const anchor = anchors[activeDirectionalArrow];

            // Screen coordinates
            let screenX = anchor.x * zoom + viewOffset.x;
            let screenY = anchor.y * zoom + viewOffset.y;

            if (activeDirectionalArrow === 'e') {
              screenX += 28;
              screenY -= 80;
            } else if (activeDirectionalArrow === 'w') {
              screenX -= 80;
              screenY -= 80;
            } else if (activeDirectionalArrow === 's') {
              screenX -= 70;
              screenY += 28;
            } else if (activeDirectionalArrow === 'n') {
              screenX -= 70;
              screenY -= 190;
            }

            return (
              <div
                className="absolute z-40 flex items-start gap-2 animate-in fade-in zoom-in-95 duration-100"
                style={{ left: `${screenX}px`, top: `${screenY}px` }}
                onMouseDown={(e) => {
                  e.stopPropagation();
                  e.preventDefault();
                }}
                onClick={(e) => {
                  e.stopPropagation();
                  e.preventDefault();
                }}
              >
                {/* Vertical Shape Pill Menu */}
                <div className="bg-white dark:bg-slate-800 border-2 border-slate-300 dark:border-slate-700 rounded-2xl shadow-2xl p-1.5 flex flex-col gap-1.5 backdrop-blur-md">
                  {QUICK_SHAPES.map((opt) => (
                    <button
                      key={opt.type}
                      onMouseDown={(e) => {
                        e.stopPropagation();
                        e.preventDefault();
                        handleQuickSpawn(activeDirectionalArrow, opt);
                      }}
                      onClick={(e) => {
                        e.stopPropagation();
                        e.preventDefault();
                        handleQuickSpawn(activeDirectionalArrow, opt);
                      }}
                      onMouseEnter={() => setPreviewQuickShape(opt)}
                      onMouseLeave={() => setPreviewQuickShape(null)}
                      className="w-8 h-8 rounded-xl flex items-center justify-center text-slate-700 dark:text-slate-200 hover:bg-blue-100 dark:hover:bg-blue-900/60 hover:text-blue-600 transition-colors"
                      title={`Spawn connected ${opt.label}`}
                    >
                      <svg className="w-5 h-5">{opt.icon}</svg>
                    </button>
                  ))}
                </div>

                {/* Big Preview Box (matching draw.io screenshot) */}
                {previewQuickShape && (
                  <div className="w-28 h-24 bg-white/95 dark:bg-slate-800/95 border-2 border-blue-400 rounded-2xl shadow-2xl flex flex-col items-center justify-center p-2 text-center pointer-events-none">
                    <svg className="w-12 h-10 mb-1">{previewQuickShape.icon}</svg>
                    <span className="text-[10px] font-semibold text-slate-700 dark:text-slate-200">
                      {previewQuickShape.label}
                    </span>
                  </div>
                )}
              </div>
            );
          })()}

          {/* 7. CONNECTOR FLOATING CONTROLS (Quick styling when arrow is clicked) */}
          {singleSelectedConnector && (() => {
            const src = singleSelectedConnector.sourceId ? activePage.elements[singleSelectedConnector.sourceId] : null;
            const tgt = singleSelectedConnector.targetId ? activePage.elements[singleSelectedConnector.targetId] : null;
            if (!src || !tgt) return null;

            const route = SvgRenderer.computeConnectorRoute(src, tgt, singleSelectedConnector.style);
            const screenX = route.midX * zoom + viewOffset.x - 70;
            const screenY = route.midY * zoom + viewOffset.y - 45;

            return (
              <div
                className="absolute z-30 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg shadow-xl p-1 flex items-center gap-1 text-xs"
                style={{ left: `${screenX}px`, top: `${screenY}px` }}
                onMouseDown={(e) => e.stopPropagation()}
                onClick={(e) => e.stopPropagation()}
              >
                <button
                  onClick={() =>
                    updateElement(singleSelectedConnector.id, {
                      style: { ...singleSelectedConnector.style, edgeStyle: 'orthogonal', curved: false },
                    })
                  }
                  className="p-1.5 rounded hover:bg-slate-100 dark:hover:bg-slate-700"
                  title="Orthogonal routing"
                >
                  <CornerDownRight className="w-3.5 h-3.5 text-blue-600" />
                </button>
                <button
                  onClick={() =>
                    updateElement(singleSelectedConnector.id, {
                      style: { ...singleSelectedConnector.style, edgeStyle: 'straight', curved: false },
                    })
                  }
                  className="p-1.5 rounded hover:bg-slate-100 dark:hover:bg-slate-700"
                  title="Straight line"
                >
                  <ArrowRight className="w-3.5 h-3.5 text-slate-600" />
                </button>
                <button
                  onClick={() =>
                    updateElement(singleSelectedConnector.id, {
                      style: { ...singleSelectedConnector.style, curved: true },
                    })
                  }
                  className="p-1.5 rounded hover:bg-slate-100 dark:hover:bg-slate-700"
                  title="Curved routing"
                >
                  <Spline className="w-3.5 h-3.5 text-slate-600" />
                </button>
                <div className="w-[1px] h-4 bg-slate-200 dark:bg-slate-700 mx-0.5" />
                <button
                  onClick={() => removeElements([singleSelectedConnector.id])}
                  className="p-1.5 rounded hover:bg-red-50 text-red-500"
                  title="Delete Connector"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            );
          })()}

          {/* 8. INLINE TEXT EDITOR OVERLAY */}
          {editingElementId && (() => {
            const el = activePage.elements[editingElementId];
            if (!el) return null;
            const screenX = el.bounds.x * zoom + viewOffset.x;
            const screenY = el.bounds.y * zoom + viewOffset.y;
            const screenW = el.bounds.width * zoom;
            const screenH = el.bounds.height * zoom;

            return (
              <textarea
                autoFocus
                value={editText}
                onChange={(e) => setEditText(e.target.value)}
                onBlur={finishInlineEdit}
                onKeyDown={(e) => {
                  if (e.key === 'Escape' || (e.key === 'Enter' && !e.shiftKey)) {
                    finishInlineEdit();
                  }
                }}
                className="absolute z-40 p-2 bg-white/95 dark:bg-slate-900/95 border-2 border-blue-500 rounded text-center text-sm shadow-2xl resize-none outline-none text-slate-800 dark:text-slate-100"
                style={{
                  left: `${screenX}px`,
                  top: `${screenY}px`,
                  width: `${screenW}px`,
                  height: `${screenH}px`,
                }}
              />
            );
          })()}

          {/* 9. INTERACTIVE MINIMAP NAVIGATOR */}
          <MiniMap canvasWidth={dimensions.width} canvasHeight={dimensions.height} />

          {/* 10. FLOATING WHITEBOARD DRAWING TOOLBAR */}
          <WhiteboardToolbar />
        </div>
      </div>
    </div>
  );
};
