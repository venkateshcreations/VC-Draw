import React, { useState } from 'react';
import {
  FileText,
  FolderOpen,
  Save,
  Undo2,
  Redo2,
  Copy,
  Scissors,
  Clipboard,
  Trash2,
  MousePointer,
  Hand,
  Square,
  Circle,
  Diamond,
  Type,
  ArrowRight,
  GitCommit,
  Grid,
  ZoomIn,
  ZoomOut,
  Maximize2,
  Download,
  Upload,
  Layout,
  Sun,
  Moon,
  Compass,
  PanelLeftClose,
  PanelLeftOpen,
  PanelRightClose,
  PanelRightOpen,
} from 'lucide-react';
import { useDiagramStore } from '../../state/diagramStore';
import { useUIStore } from '../../state/uiStore';
import { MaxGraphWrapper } from '../../diagram-engine/maxGraphWrapper';

export const MainToolbar: React.FC = () => {
  const document = useDiagramStore((s) => s.document);
  const activeTool = useDiagramStore((s) => s.activeTool);
  const setActiveTool = useDiagramStore((s) => s.setActiveTool);
  const undo = useDiagramStore((s) => s.undo);
  const redo = useDiagramStore((s) => s.redo);
  const canUndo = useDiagramStore((s) => s.canUndo());
  const canRedo = useDiagramStore((s) => s.canRedo());
  const copySelected = useDiagramStore((s) => s.copySelected);
  const cutSelected = useDiagramStore((s) => s.cutSelected);
  const paste = useDiagramStore((s) => s.paste);
  const removeElements = useDiagramStore((s) => s.removeElements);
  const selectedIds = useDiagramStore((s) => s.selectedIds);
  const addElement = useDiagramStore((s) => s.addElement);
  const zoomIn = useDiagramStore((s) => s.zoomIn);
  const zoomOut = useDiagramStore((s) => s.zoomOut);
  const zoomToFit = useDiagramStore((s) => s.zoomToFit);
  const toggleGrid = useDiagramStore((s) => s.toggleGrid);
  const currentFilePath = useDiagramStore((s) => s.currentFilePath);

  const theme = useUIStore((s) => s.theme);
  const setTheme = useUIStore((s) => s.setTheme);
  const setExportOpen = useUIStore((s) => s.setExportOpen);
  const setImportOpen = useUIStore((s) => s.setImportOpen);
  const setTemplatesOpen = useUIStore((s) => s.setTemplatesOpen);
  const leftSidebarOpen = useUIStore((s) => s.leftSidebarOpen);
  const toggleLeftSidebar = useUIStore((s) => s.toggleLeftSidebar);
  const rightSidebarOpen = useUIStore((s) => s.rightSidebarOpen);
  const toggleRightSidebar = useUIStore((s) => s.toggleRightSidebar);

  const [layoutDropdownOpen, setLayoutDropdownOpen] = useState(false);

  const activePage = document.pages[document.activePageIndex] || document.pages[0];

  const handleSave = async () => {
    const json = JSON.stringify(document, null, 2);
    if (window.electronAPI) {
      if (currentFilePath) {
        await window.electronAPI.writeFile(currentFilePath, json);
      } else {
        const res = await window.electronAPI.saveFileDialog(json, {
          defaultPath: `${document.name}.vcdraw`,
        });
        if (res?.filePath) {
          useDiagramStore.getState().setCurrentFilePath(res.filePath);
          useDiagramStore.getState().markDirty(false);
        }
      }
    } else {
      const blob = new Blob([json], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = window.document.createElement('a');
      a.href = url;
      a.download = `${document.name}.vcdraw`;
      a.click();
      URL.revokeObjectURL(url);
      useDiagramStore.getState().markDirty(false);
    }
  };

  const insertQuickShape = (shapeType: string) => {
    addElement({
      id: 'elem-' + Math.random().toString(36).substring(2, 9),
      type: shapeType === 'text' ? 'text' : 'shape',
      shapeType,
      label: shapeType === 'text' ? 'Text' : shapeType.toUpperCase(),
      bounds: {
        x: 250 + (Object.keys(activePage.elements).length % 5) * 30,
        y: 180 + (Object.keys(activePage.elements).length % 5) * 30,
        width: shapeType === 'circle' ? 80 : 120,
        height: shapeType === 'circle' ? 80 : 60,
      },
      style: {
        fillColor: shapeType === 'diamond' ? '#fef3c7' : '#eff6ff',
        strokeColor: shapeType === 'diamond' ? '#d97706' : '#3b82f6',
        strokeWidth: 2,
        rounded: shapeType === 'rounded',
      },
      layerId: activePage.activeLayerId,
    });
  };

  return (
    <div className="h-10 bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 flex items-center px-2 gap-1 select-none z-30 overflow-x-auto text-xs">
      {/* Sidebar Toggle Left */}
      <button
        onClick={toggleLeftSidebar}
        className="p-1.5 rounded hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300"
        title="Toggle Shapes Sidebar"
      >
        {leftSidebarOpen ? <PanelLeftClose className="w-4 h-4" /> : <PanelLeftOpen className="w-4 h-4 text-blue-600" />}
      </button>

      <div className="w-[1px] h-5 bg-slate-200 dark:bg-slate-800 mx-0.5" />

      {/* Primary Actions: Open, Save, Templates */}
      <button
        onClick={() => useDiagramStore.getState().newDocument()}
        className="p-1.5 rounded hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300"
        title="New Document (Ctrl+N)"
      >
        <FileText className="w-4 h-4" />
      </button>
      <button
        onClick={() => setImportOpen(true)}
        className="p-1.5 rounded hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300"
        title="Open / Import (Ctrl+O)"
      >
        <FolderOpen className="w-4 h-4" />
      </button>
      <button
        onClick={handleSave}
        className="p-1.5 rounded hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300"
        title="Save (Ctrl+S)"
      >
        <Save className="w-4 h-4" />
      </button>

      <div className="w-[1px] h-5 bg-slate-200 dark:bg-slate-800 mx-0.5" />

      {/* Undo / Redo */}
      <button
        onClick={undo}
        disabled={!canUndo}
        className="p-1.5 rounded hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300 disabled:opacity-40"
        title="Undo (Ctrl+Z)"
      >
        <Undo2 className="w-4 h-4" />
      </button>
      <button
        onClick={redo}
        disabled={!canRedo}
        className="p-1.5 rounded hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300 disabled:opacity-40"
        title="Redo (Ctrl+Y)"
      >
        <Redo2 className="w-4 h-4" />
      </button>

      <div className="w-[1px] h-5 bg-slate-200 dark:bg-slate-800 mx-0.5" />

      {/* Clipboard / Delete */}
      <button
        onClick={cutSelected}
        disabled={selectedIds.length === 0}
        className="p-1.5 rounded hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300 disabled:opacity-40"
        title="Cut (Ctrl+X)"
      >
        <Scissors className="w-4 h-4" />
      </button>
      <button
        onClick={copySelected}
        disabled={selectedIds.length === 0}
        className="p-1.5 rounded hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300 disabled:opacity-40"
        title="Copy (Ctrl+C)"
      >
        <Copy className="w-4 h-4" />
      </button>
      <button
        onClick={() => paste()}
        className="p-1.5 rounded hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300"
        title="Paste (Ctrl+V)"
      >
        <Clipboard className="w-4 h-4" />
      </button>
      <button
        onClick={() => removeElements(selectedIds)}
        disabled={selectedIds.length === 0}
        className="p-1.5 rounded hover:bg-slate-100 dark:hover:bg-slate-800 text-red-500 disabled:opacity-40"
        title="Delete (Del)"
      >
        <Trash2 className="w-4 h-4" />
      </button>

      <div className="w-[1px] h-5 bg-slate-200 dark:bg-slate-800 mx-0.5" />

      {/* Interactive Tool Selector */}
      <button
        onClick={() => setActiveTool('select')}
        className={`p-1.5 rounded transition-colors ${
          activeTool === 'select'
            ? 'bg-blue-100 dark:bg-blue-900/60 text-blue-600 dark:text-blue-400 font-semibold'
            : 'hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300'
        }`}
        title="Select Tool (V)"
      >
        <MousePointer className="w-4 h-4" />
      </button>
      <button
        onClick={() => setActiveTool('pan')}
        className={`p-1.5 rounded transition-colors ${
          activeTool === 'pan'
            ? 'bg-blue-100 dark:bg-blue-900/60 text-blue-600 dark:text-blue-400 font-semibold'
            : 'hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300'
        }`}
        title="Pan Tool (H or Space+Drag)"
      >
        <Hand className="w-4 h-4" />
      </button>

      <div className="w-[1px] h-5 bg-slate-200 dark:bg-slate-800 mx-0.5" />

      {/* Quick Insert Buttons */}
      <button
        onClick={() => insertQuickShape('rectangle')}
        className="p-1.5 rounded hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300"
        title="Insert Rectangle"
      >
        <Square className="w-4 h-4" />
      </button>
      <button
        onClick={() => insertQuickShape('circle')}
        className="p-1.5 rounded hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300"
        title="Insert Circle"
      >
        <Circle className="w-4 h-4" />
      </button>
      <button
        onClick={() => insertQuickShape('diamond')}
        className="p-1.5 rounded hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300"
        title="Insert Decision / Diamond"
      >
        <Diamond className="w-4 h-4" />
      </button>
      <button
        onClick={() => insertQuickShape('text')}
        className="p-1.5 rounded hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300"
        title="Insert Text"
      >
        <Type className="w-4 h-4" />
      </button>

      <div className="w-[1px] h-5 bg-slate-200 dark:bg-slate-800 mx-0.5" />

      {/* Automatic Layouts Menu */}
      <div className="relative">
        <button
          onClick={() => setLayoutDropdownOpen(!layoutDropdownOpen)}
          className="px-2 py-1.5 rounded hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300 flex items-center gap-1 font-medium"
          title="Auto Layout Engine"
        >
          <Layout className="w-4 h-4 text-blue-600" />
          <span>Auto Layout</span>
        </button>

        {layoutDropdownOpen && (
          <div className="absolute left-0 top-full mt-1 w-52 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl shadow-2xl py-1.5 z-50 animate-in fade-in zoom-in-95 duration-100">
            {[
              { id: 'horizontal', label: 'Horizontal Flow (Left to Right)' },
              { id: 'vertical', label: 'Vertical Flow (Top to Bottom)' },
              { id: 'grid', label: 'Tidy Grid Matrix' },
              { id: 'radial', label: 'Radial / Circular Flow' },
            ].map((layout) => (
              <button
                key={layout.id}
                onClick={() => {
                  useDiagramStore.getState().applyAutoLayout(layout.id as any);
                  setLayoutDropdownOpen(false);
                }}
                className="w-full px-3 py-1.5 text-left hover:bg-blue-50 dark:hover:bg-blue-900/30 text-slate-700 dark:text-slate-200 text-xs font-medium transition-colors"
              >
                {layout.label}
              </button>
            ))}
          </div>
        )}
      </div>

      <div className="w-[1px] h-5 bg-slate-200 dark:bg-slate-800 mx-0.5" />

      {/* Templates Gallery Button */}
      <button
        onClick={() => setTemplatesOpen(true)}
        className="px-2.5 py-1 bg-blue-50 dark:bg-blue-950/40 text-blue-600 dark:text-blue-400 hover:bg-blue-100 rounded border border-blue-200 dark:border-blue-800 flex items-center gap-1.5 font-medium"
      >
        <Compass className="w-3.5 h-3.5" />
        Templates
      </button>

      {/* Export Button */}
      <button
        onClick={() => setExportOpen(true)}
        className="px-2.5 py-1 bg-blue-600 hover:bg-blue-700 text-white rounded flex items-center gap-1.5 font-medium shadow-sm transition-colors"
      >
        <Download className="w-3.5 h-3.5" />
        Export
      </button>

      {/* View & Zoom Controls */}
      <div className="ml-auto flex items-center gap-1">
        <button
          onClick={zoomOut}
          className="p-1.5 rounded hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300"
          title="Zoom Out (Ctrl -)"
        >
          <ZoomOut className="w-4 h-4" />
        </button>
        <button
          onClick={() => zoomToFit(1200, 800)}
          className="p-1.5 rounded hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300"
          title="Fit to Screen"
        >
          <Maximize2 className="w-4 h-4" />
        </button>
        <button
          onClick={zoomIn}
          className="p-1.5 rounded hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300"
          title="Zoom In (Ctrl +)"
        >
          <ZoomIn className="w-4 h-4" />
        </button>
        <button
          onClick={toggleGrid}
          className="p-1.5 rounded hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300"
          title="Toggle Grid"
        >
          <Grid className="w-4 h-4" />
        </button>

        {/* Theme Toggle */}
        <button
          onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
          className="p-1.5 rounded hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300"
          title={theme === 'dark' ? 'Light Theme' : 'Dark Theme'}
        >
          {theme === 'dark' ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4 text-slate-600" />}
        </button>

        <div className="w-[1px] h-5 bg-slate-200 dark:bg-slate-800 mx-0.5" />

        {/* Sidebar Toggle Right */}
        <button
          onClick={toggleRightSidebar}
          className="p-1.5 rounded hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300"
          title="Toggle Inspector Sidebar"
        >
          {rightSidebarOpen ? <PanelRightClose className="w-4 h-4" /> : <PanelRightOpen className="w-4 h-4 text-blue-600" />}
        </button>
      </div>
    </div>
  );
};
