import React, { useState } from 'react';
import { Plus, X, Layers, Copy, Edit2, ZoomIn, ZoomOut, Maximize2 } from 'lucide-react';
import { useDiagramStore } from '../../state/diagramStore';
import { useUIStore } from '../../state/uiStore';

export const BottomBar: React.FC = () => {
  const document = useDiagramStore((s) => s.document);
  const isDirty = useDiagramStore((s) => s.isDirty);
  const addPage = useDiagramStore((s) => s.addPage);
  const deletePage = useDiagramStore((s) => s.deletePage);
  const switchPage = useDiagramStore((s) => s.switchPage);
  const renamePage = useDiagramStore((s) => s.renamePage);
  const duplicatePage = useDiagramStore((s) => s.duplicatePage);
  const setZoom = useDiagramStore((s) => s.setZoom);
  const zoomIn = useDiagramStore((s) => s.zoomIn);
  const zoomOut = useDiagramStore((s) => s.zoomOut);
  const zoomToFit = useDiagramStore((s) => s.zoomToFit);

  const bottomBarOpen = useUIStore((s) => s.bottomBarOpen);
  const setLayersOpen = useUIStore((s) => s.setLayersOpen);

  const [editingIndex, setEditingIndex] = useState<number | null>(null);
  const [editingName, setEditingName] = useState('');

  const activePage = document.pages[document.activePageIndex] || document.pages[0];
  const zoomPercentage = Math.round((activePage?.settings?.zoom || 1) * 100);

  if (!bottomBarOpen) return null;

  const handleStartRename = (idx: number, currentName: string) => {
    setEditingIndex(idx);
    setEditingName(currentName);
  };

  const handleFinishRename = (idx: number) => {
    if (editingName.trim()) {
      renamePage(idx, editingName.trim());
    }
    setEditingIndex(null);
  };

  return (
    <div className="h-8 bg-slate-100 dark:bg-slate-900 border-t border-slate-200 dark:border-slate-800 flex items-center px-2 select-none z-30 text-xs">
      {/* Pages Tabs */}
      <div className="flex items-center gap-1 overflow-x-auto flex-1 max-w-2xl py-1">
        {document.pages.map((page, idx) => {
          const isActive = idx === document.activePageIndex;

          if (editingIndex === idx) {
            return (
              <input
                key={page.id}
                autoFocus
                type="text"
                value={editingName}
                onChange={(e) => setEditingName(e.target.value)}
                onBlur={() => handleFinishRename(idx)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') handleFinishRename(idx);
                  if (e.key === 'Escape') setEditingIndex(null);
                }}
                className="px-2 py-0.5 text-xs bg-white dark:bg-slate-800 border border-blue-500 rounded outline-none"
              />
            );
          }

          return (
            <div
              key={page.id}
              onClick={() => switchPage(idx)}
              onDoubleClick={() => handleStartRename(idx, page.name)}
              className={`group flex items-center gap-1.5 px-3 py-1 rounded cursor-pointer transition-colors ${
                isActive
                  ? 'bg-white dark:bg-slate-800 text-blue-600 dark:text-blue-400 font-semibold shadow-sm border border-slate-200 dark:border-slate-700'
                  : 'text-slate-600 dark:text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-800/60'
              }`}
            >
              <span className="truncate max-w-[120px]">{page.name}</span>

              {/* Action buttons on tab */}
              <div className="hidden group-hover:flex items-center gap-1">
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    duplicatePage(idx);
                  }}
                  className="p-0.5 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
                  title="Duplicate Page"
                >
                  <Copy className="w-2.5 h-2.5" />
                </button>
                {document.pages.length > 1 && (
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      deletePage(idx);
                    }}
                    className="p-0.5 text-slate-400 hover:text-red-500"
                    title="Delete Page"
                  >
                    <X className="w-2.5 h-2.5" />
                  </button>
                )}
              </div>
            </div>
          );
        })}

        {/* Add Page Button */}
        <button
          onClick={() => addPage()}
          className="p-1 text-slate-500 hover:text-blue-600 hover:bg-slate-200 dark:hover:bg-slate-800 rounded transition-colors"
          title="Add New Page"
        >
          <Plus className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* Center status */}
      <div className="hidden md:flex items-center gap-2 text-[11px] text-slate-500 mx-4">
        <span>{Object.keys(activePage.elements).length} elements</span>
        <span>•</span>
        <span className={isDirty ? 'text-amber-600 dark:text-amber-400 font-medium' : 'text-slate-400'}>
          {isDirty ? 'Unsaved Changes' : 'Saved to Local'}
        </span>
      </div>

      {/* Right controls: Layers & Zoom */}
      <div className="ml-auto flex items-center gap-2">
        {/* Layers Button */}
        <button
          onClick={() => setLayersOpen(true)}
          className="flex items-center gap-1 px-2 py-0.5 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-800 rounded text-xs"
          title="Manage Diagram Layers"
        >
          <Layers className="w-3.5 h-3.5 text-blue-600" />
          <span>Layers ({activePage.layers.length})</span>
        </button>

        <div className="w-[1px] h-4 bg-slate-300 dark:bg-slate-700" />

        {/* Zoom Controls */}
        <div className="flex items-center gap-1 text-slate-600 dark:text-slate-300">
          <button
            onClick={zoomOut}
            className="p-1 hover:bg-slate-200 dark:hover:bg-slate-800 rounded"
            title="Zoom Out"
          >
            <ZoomOut className="w-3.5 h-3.5" />
          </button>
          <span className="font-mono text-[11px] w-12 text-center">{zoomPercentage}%</span>
          <button
            onClick={zoomIn}
            className="p-1 hover:bg-slate-200 dark:hover:bg-slate-800 rounded"
            title="Zoom In"
          >
            <ZoomIn className="w-3.5 h-3.5" />
          </button>
          <button
            onClick={() => zoomToFit(1200, 800)}
            className="p-1 hover:bg-slate-200 dark:hover:bg-slate-800 rounded"
            title="Fit to Screen"
          >
            <Maximize2 className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
};
