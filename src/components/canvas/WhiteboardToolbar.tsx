import React from 'react';
import { useUIStore } from '../../state/uiStore';
import { useDiagramStore } from '../../state/diagramStore';
import {
  MousePointer,
  Pencil,
  Highlighter,
  Eraser,
  StickyNote,
  Zap,
  Sparkles,
  Layout,
} from 'lucide-react';

const PEN_COLORS = [
  { name: 'Charcoal', value: '#1e293b' },
  { name: 'Royal Blue', value: '#2563eb' },
  { name: 'Emerald', value: '#059669' },
  { name: 'Crimson', value: '#dc2626' },
  { name: 'Purple', value: '#9333ea' },
  { name: 'Amber', value: '#d97706' },
  { name: 'Cyan', value: '#0891b2' },
  { name: 'Pure White', value: '#ffffff' },
];

const STICKY_COLORS = [
  { name: 'Yellow', bg: '#fef08a', border: '#eab308' },
  { name: 'Green', bg: '#bbf7d0', border: '#22c55e' },
  { name: 'Blue', bg: '#bfdbfe', border: '#3b82f6' },
  { name: 'Pink', bg: '#fbcfe8', border: '#ec4899' },
  { name: 'Purple', bg: '#e9d5ff', border: '#a855f7' },
];

export const WhiteboardToolbar: React.FC = () => {
  const workspaceMode = useUIStore((s) => s.workspaceMode);
  const setWorkspaceMode = useUIStore((s) => s.setWorkspaceMode);
  const whiteboardTool = useUIStore((s) => s.whiteboardTool);
  const setWhiteboardTool = useUIStore((s) => s.setWhiteboardTool);
  const penColor = useUIStore((s) => s.penColor);
  const setPenColor = useUIStore((s) => s.setPenColor);
  const penWidth = useUIStore((s) => s.penWidth);
  const setPenWidth = useUIStore((s) => s.setPenWidth);
  const stickyColor = useUIStore((s) => s.stickyColor);
  const setStickyColor = useUIStore((s) => s.setStickyColor);

  const document = useDiagramStore((s) => s.document);
  const addElement = useDiagramStore((s) => s.addElement);
  const activePage = document.pages[document.activePageIndex] || document.pages[0];
  const { viewOffset, zoom } = activePage.settings;

  // Add a sticky note at canvas center
  const spawnStickyNote = (colorObj: typeof STICKY_COLORS[0]) => {
    const centerCanvasX = (-viewOffset.x + 600) / zoom;
    const centerCanvasY = (-viewOffset.y + 350) / zoom;
    const newId = 'sticky-' + Math.random().toString(36).substring(2, 9);

    addElement({
      id: newId,
      type: 'shape',
      shapeType: 'rectangle',
      label: 'New Idea...',
      bounds: {
        x: Math.round(centerCanvasX - 70),
        y: Math.round(centerCanvasY - 70),
        width: 140,
        height: 140,
      },
      style: {
        fillColor: colorObj.bg,
        strokeColor: colorObj.border,
        strokeWidth: 1.5,
        shadow: true,
        fontFamily: 'Caveat, "Comic Sans MS", cursive, sans-serif',
        fontSize: 16,
        fontColor: '#1e293b',
      },
      layerId: activePage.activeLayerId,
    });
    setWhiteboardTool('select');
  };

  return (
    <div
      onMouseDown={(e) => e.stopPropagation()}
      onMouseUp={(e) => e.stopPropagation()}
      onClick={(e) => e.stopPropagation()}
      className="absolute top-4 left-1/2 -translate-x-1/2 z-40 flex items-center gap-2 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border border-slate-200 dark:border-slate-800 rounded-2xl shadow-2xl p-1.5 animate-in fade-in slide-in-from-top-2 duration-150"
    >
      {/* Mode Switcher Pill */}
      <div className="flex bg-slate-100 dark:bg-slate-800 p-0.5 rounded-xl text-xs font-semibold">
        <button
          onClick={() => setWorkspaceMode('diagram')}
          className={`px-2.5 py-1 rounded-lg flex items-center gap-1.5 transition-all ${
            workspaceMode === 'diagram'
              ? 'bg-white dark:bg-slate-700 text-blue-600 dark:text-blue-400 shadow-sm'
              : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
          }`}
        >
          <Layout className="w-3.5 h-3.5" />
          <span>Diagram</span>
        </button>
        <button
          onClick={() => setWorkspaceMode('whiteboard')}
          className={`px-2.5 py-1 rounded-lg flex items-center gap-1.5 transition-all ${
            workspaceMode === 'whiteboard'
              ? 'bg-white dark:bg-slate-700 text-purple-600 dark:text-purple-400 shadow-sm'
              : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
          }`}
        >
          <Sparkles className="w-3.5 h-3.5" />
          <span>Whiteboard</span>
        </button>
      </div>

      {/* Whiteboard Specific Tools (visible when in whiteboard mode) */}
      {workspaceMode === 'whiteboard' && (
        <>
          <div className="w-[1px] h-6 bg-slate-200 dark:bg-slate-700 mx-1" />

          {/* Tools: Select, Pen, Highlighter, Eraser, Laser */}
          <div className="flex items-center gap-1">
            <button
              onClick={() => setWhiteboardTool('select')}
              className={`p-2 rounded-xl transition-all ${
                whiteboardTool === 'select'
                  ? 'bg-blue-100 dark:bg-blue-900/60 text-blue-600 dark:text-blue-400 font-bold'
                  : 'hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300'
              }`}
              title="Select / Move"
            >
              <MousePointer className="w-4 h-4" />
            </button>

            <button
              onClick={() => setWhiteboardTool('pen')}
              className={`p-2 rounded-xl transition-all ${
                whiteboardTool === 'pen'
                  ? 'bg-blue-100 dark:bg-blue-900/60 text-blue-600 dark:text-blue-400 font-bold'
                  : 'hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300'
              }`}
              title="Draw Pen (Freehand)"
            >
              <Pencil className="w-4 h-4" />
            </button>

            <button
              onClick={() => setWhiteboardTool('highlighter')}
              className={`p-2 rounded-xl transition-all ${
                whiteboardTool === 'highlighter'
                  ? 'bg-amber-100 dark:bg-amber-900/60 text-amber-600 dark:text-amber-400 font-bold'
                  : 'hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300'
              }`}
              title="Highlighter"
            >
              <Highlighter className="w-4 h-4" />
            </button>

            <button
              onClick={() => setWhiteboardTool('eraser')}
              className={`p-2 rounded-xl transition-all ${
                whiteboardTool === 'eraser'
                  ? 'bg-red-100 dark:bg-red-900/60 text-red-600 dark:text-red-400 font-bold'
                  : 'hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300'
              }`}
              title="Stroke Eraser"
            >
              <Eraser className="w-4 h-4" />
            </button>

            <button
              onClick={() => setWhiteboardTool('laser')}
              className={`p-2 rounded-xl transition-all ${
                whiteboardTool === 'laser'
                  ? 'bg-rose-100 dark:bg-rose-900/60 text-rose-600 dark:text-rose-400 font-bold'
                  : 'hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300'
              }`}
              title="Laser Presentation Pointer"
            >
              <Zap className="w-4 h-4" />
            </button>
          </div>

          <div className="w-[1px] h-6 bg-slate-200 dark:bg-slate-700 mx-1" />

          {/* Quick Sticky Note Spawner */}
          <div className="flex items-center gap-1">
            <span className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider ml-1">Notes:</span>
            {STICKY_COLORS.map((col) => (
              <button
                key={col.name}
                onClick={() => spawnStickyNote(col)}
                className="w-5 h-5 rounded-md border shadow-sm hover:scale-125 transition-transform"
                style={{ backgroundColor: col.bg, borderColor: col.border }}
                title={`Spawn ${col.name} Sticky Note`}
              />
            ))}
          </div>

          <div className="w-[1px] h-6 bg-slate-200 dark:bg-slate-700 mx-1" />

          {/* Pen Color Presets */}
          <div className="flex items-center gap-1">
            {PEN_COLORS.map((col) => (
              <button
                key={col.name}
                onClick={() => setPenColor(col.value)}
                className={`w-4 h-4 rounded-full border transition-transform ${
                  penColor === col.value ? 'scale-125 ring-2 ring-blue-500' : 'hover:scale-110'
                }`}
                style={{ backgroundColor: col.value, borderColor: '#cbd5e1' }}
                title={col.name}
              />
            ))}
          </div>

          {/* Pen Width */}
          <div className="flex items-center gap-1 ml-1 bg-slate-100 dark:bg-slate-800 p-0.5 rounded-lg text-[10px] font-bold">
            {[2, 4, 8].map((w) => (
              <button
                key={w}
                onClick={() => setPenWidth(w)}
                className={`px-1.5 py-0.5 rounded ${
                  penWidth === w ? 'bg-white dark:bg-slate-700 text-blue-600 shadow-sm' : 'text-slate-500'
                }`}
              >
                {w}px
              </button>
            ))}
          </div>
        </>
      )}
    </div>
  );
};
