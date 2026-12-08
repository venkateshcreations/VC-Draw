import React, { useState, useRef, useEffect } from 'react';
import {
  FileText,
  FolderOpen,
  Save,
  Download,
  Upload,
  Printer,
  Undo2,
  Redo2,
  Copy,
  Scissors,
  Clipboard,
  Trash2,
  ZoomIn,
  ZoomOut,
  Maximize2,
  Grid,
  Moon,
  Sun,
  LayoutGrid,
  HelpCircle,
  Info,
  Keyboard,
  Compass,
} from 'lucide-react';
import { useDiagramStore } from '../../state/diagramStore';
import { useUIStore } from '../../state/uiStore';
import { DrawioConverter } from '../../import-export/drawioConverter';

export const MenuBar: React.FC = () => {
  const [activeMenu, setActiveMenu] = useState<string | null>(null);
  const menuBarRef = useRef<HTMLDivElement>(null);

  const document = useDiagramStore((s) => s.document);
  const isDirty = useDiagramStore((s) => s.isDirty);
  const currentFilePath = useDiagramStore((s) => s.currentFilePath);
  const newDocument = useDiagramStore((s) => s.newDocument);
  const setDocument = useDiagramStore((s) => s.setDocument);
  const undo = useDiagramStore((s) => s.undo);
  const redo = useDiagramStore((s) => s.redo);
  const canUndo = useDiagramStore((s) => s.canUndo());
  const canRedo = useDiagramStore((s) => s.canRedo());
  const copySelected = useDiagramStore((s) => s.copySelected);
  const cutSelected = useDiagramStore((s) => s.cutSelected);
  const paste = useDiagramStore((s) => s.paste);
  const removeElements = useDiagramStore((s) => s.removeElements);
  const duplicateElements = useDiagramStore((s) => s.duplicateElements);
  const selectedIds = useDiagramStore((s) => s.selectedIds);
  const setSelectedIds = useDiagramStore((s) => s.setSelectedIds);
  const zoomIn = useDiagramStore((s) => s.zoomIn);
  const zoomOut = useDiagramStore((s) => s.zoomOut);
  const zoomToActual = useDiagramStore((s) => s.zoomToActual);
  const toggleGrid = useDiagramStore((s) => s.toggleGrid);
  const toggleRulers = useDiagramStore((s) => s.toggleRulers);
  const toggleGuides = useDiagramStore((s) => s.toggleGuides);
  const bringToFront = useDiagramStore((s) => s.bringToFront);
  const sendToBack = useDiagramStore((s) => s.sendToBack);
  const bringForward = useDiagramStore((s) => s.bringForward);
  const sendBackward = useDiagramStore((s) => s.sendBackward);
  const groupSelected = useDiagramStore((s) => s.groupSelected);
  const ungroupSelected = useDiagramStore((s) => s.ungroupSelected);
  const alignElements = useDiagramStore((s) => s.alignElements);
  const distributeElements = useDiagramStore((s) => s.distributeElements);
  const addElement = useDiagramStore((s) => s.addElement);

  const theme = useUIStore((s) => s.theme);
  const setTheme = useUIStore((s) => s.setTheme);
  const setExportOpen = useUIStore((s) => s.setExportOpen);
  const setImportOpen = useUIStore((s) => s.setImportOpen);
  const setTemplatesOpen = useUIStore((s) => s.setTemplatesOpen);
  const setShortcutsOpen = useUIStore((s) => s.setShortcutsOpen);
  const setAboutOpen = useUIStore((s) => s.setAboutOpen);
  const setPageSetupOpen = useUIStore((s) => s.setPageSetupOpen);

  const activePage = document.pages[document.activePageIndex] || document.pages[0];

  // Close menus when clicking outside
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (menuBarRef.current && !menuBarRef.current.contains(e.target as Node)) {
        setActiveMenu(null);
      }
    };
    window.addEventListener('mousedown', handleClickOutside);
    return () => window.removeEventListener('mousedown', handleClickOutside);
  }, []);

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
      // Browser fallback: download blob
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

  const handleOpenFile = async () => {
    if (window.electronAPI) {
      const res = await window.electronAPI.openFileDialog();
      if (res) {
        try {
          if (res.filePath.endsWith('.vcdraw') || res.filePath.endsWith('.json')) {
            const parsed = JSON.parse(res.content);
            setDocument(parsed, res.filePath);
          } else if (res.filePath.endsWith('.drawio') || res.filePath.endsWith('.xml')) {
            const imported = DrawioConverter.fromXml(res.content);
            setDocument(imported, res.filePath);
          }
        } catch (e) {
          alert('Could not open file: ' + String(e));
        }
      }
    } else {
      setImportOpen(true);
    }
  };

  const menuItems = [
    {
      id: 'file',
      label: 'File',
      children: [
        { label: 'New Diagram', icon: FileText, shortcut: 'Ctrl+N', action: () => newDocument() },
        { label: 'Open...', icon: FolderOpen, shortcut: 'Ctrl+O', action: handleOpenFile },
        { label: 'Browse Templates...', icon: Compass, action: () => setTemplatesOpen(true) },
        { divider: true },
        { label: 'Save', icon: Save, shortcut: 'Ctrl+S', action: handleSave },
        { label: 'Save As...', icon: Save, shortcut: 'Ctrl+Shift+S', action: handleSave },
        { divider: true },
        { label: 'Import...', icon: Upload, action: () => setImportOpen(true) },
        { label: 'Export...', icon: Download, action: () => setExportOpen(true) },
        { divider: true },
        { label: 'Page Setup...', action: () => setPageSetupOpen(true) },
        { label: 'Print / Export to PDF', icon: Printer, shortcut: 'Ctrl+P', action: () => setExportOpen(true) },
      ],
    },
    {
      id: 'edit',
      label: 'Edit',
      children: [
        { label: 'Undo', icon: Undo2, shortcut: 'Ctrl+Z', disabled: !canUndo, action: undo },
        { label: 'Redo', icon: Redo2, shortcut: 'Ctrl+Y', disabled: !canRedo, action: redo },
        { divider: true },
        { label: 'Cut', icon: Scissors, shortcut: 'Ctrl+X', disabled: selectedIds.length === 0, action: cutSelected },
        { label: 'Copy', icon: Copy, shortcut: 'Ctrl+C', disabled: selectedIds.length === 0, action: copySelected },
        { label: 'Paste', icon: Clipboard, shortcut: 'Ctrl+V', action: () => paste() },
        { label: 'Duplicate', shortcut: 'Ctrl+D', disabled: selectedIds.length === 0, action: () => duplicateElements(selectedIds) },
        { label: 'Delete', icon: Trash2, shortcut: 'Delete', disabled: selectedIds.length === 0, action: () => removeElements(selectedIds) },
        { divider: true },
        {
          label: 'Select All',
          shortcut: 'Ctrl+A',
          action: () => setSelectedIds(Object.keys(activePage.elements)),
        },
      ],
    },
    {
      id: 'view',
      label: 'View',
      children: [
        { label: 'Zoom In', icon: ZoomIn, shortcut: 'Ctrl +', action: zoomIn },
        { label: 'Zoom Out', icon: ZoomOut, shortcut: 'Ctrl -', action: zoomOut },
        { label: 'Actual Size (100%)', shortcut: 'Ctrl+0', action: zoomToActual },
        { divider: true },
        { label: 'Toggle Grid', icon: Grid, action: toggleGrid },
        { label: 'Toggle Rulers', action: toggleRulers },
        { label: 'Toggle Smart Guides', action: toggleGuides },
        { divider: true },
        {
          label: theme === 'dark' ? 'Switch to Light Theme' : 'Switch to Dark Theme',
          icon: theme === 'dark' ? Sun : Moon,
          action: () => setTheme(theme === 'dark' ? 'light' : 'dark'),
        },
      ],
    },
    {
      id: 'arrange',
      label: 'Arrange',
      children: [
        { label: 'Bring to Front', shortcut: 'Ctrl+]', disabled: selectedIds.length === 0, action: () => bringToFront(selectedIds) },
        { label: 'Send to Back', shortcut: 'Ctrl+[', disabled: selectedIds.length === 0, action: () => sendToBack(selectedIds) },
        { label: 'Bring Forward', disabled: selectedIds.length === 0, action: () => bringForward(selectedIds) },
        { label: 'Send Backward', disabled: selectedIds.length === 0, action: () => sendBackward(selectedIds) },
        { divider: true },
        { label: 'Align Left', disabled: selectedIds.length < 2, action: () => alignElements('left') },
        { label: 'Align Center', disabled: selectedIds.length < 2, action: () => alignElements('center') },
        { label: 'Align Right', disabled: selectedIds.length < 2, action: () => alignElements('right') },
        { label: 'Align Top', disabled: selectedIds.length < 2, action: () => alignElements('top') },
        { label: 'Align Middle', disabled: selectedIds.length < 2, action: () => alignElements('middle') },
        { label: 'Align Bottom', disabled: selectedIds.length < 2, action: () => alignElements('bottom') },
        { divider: true },
        { label: 'Distribute Horizontally', disabled: selectedIds.length < 3, action: () => distributeElements('horizontal') },
        { label: 'Distribute Vertically', disabled: selectedIds.length < 3, action: () => distributeElements('vertical') },
        { divider: true },
        { label: 'Group Selection', shortcut: 'Ctrl+G', disabled: selectedIds.length < 2, action: groupSelected },
        { label: 'Ungroup', shortcut: 'Ctrl+Shift+G', disabled: selectedIds.length === 0, action: ungroupSelected },
      ],
    },
    {
      id: 'insert',
      label: 'Insert',
      children: [
        {
          label: 'Rectangle',
          action: () =>
            addElement({
              id: 'elem-' + Math.random().toString(36).substring(2, 9),
              type: 'shape',
              shapeType: 'rectangle',
              label: 'Rectangle',
              bounds: { x: 200, y: 150, width: 120, height: 60 },
              style: { fillColor: '#eff6ff', strokeColor: '#3b82f6', strokeWidth: 2 },
              layerId: activePage.activeLayerId,
            }),
        },
        {
          label: 'Rounded Rectangle',
          action: () =>
            addElement({
              id: 'elem-' + Math.random().toString(36).substring(2, 9),
              type: 'shape',
              shapeType: 'rounded',
              label: 'Rounded',
              bounds: { x: 220, y: 170, width: 120, height: 60 },
              style: { fillColor: '#eff6ff', strokeColor: '#3b82f6', strokeWidth: 2, rounded: true },
              layerId: activePage.activeLayerId,
            }),
        },
        {
          label: 'Circle / Ellipse',
          action: () =>
            addElement({
              id: 'elem-' + Math.random().toString(36).substring(2, 9),
              type: 'shape',
              shapeType: 'ellipse',
              label: 'Circle',
              bounds: { x: 240, y: 190, width: 90, height: 90 },
              style: { fillColor: '#eff6ff', strokeColor: '#3b82f6', strokeWidth: 2 },
              layerId: activePage.activeLayerId,
            }),
        },
        {
          label: 'Diamond / Decision',
          action: () =>
            addElement({
              id: 'elem-' + Math.random().toString(36).substring(2, 9),
              type: 'shape',
              shapeType: 'diamond',
              label: 'Decision?',
              bounds: { x: 260, y: 210, width: 110, height: 80 },
              style: { fillColor: '#fef3c7', strokeColor: '#d97706', strokeWidth: 2 },
              layerId: activePage.activeLayerId,
            }),
        },
        {
          label: 'Text Box',
          action: () =>
            addElement({
              id: 'elem-' + Math.random().toString(36).substring(2, 9),
              type: 'text',
              shapeType: 'text',
              label: 'Text Description',
              bounds: { x: 280, y: 230, width: 140, height: 40 },
              style: { fillColor: 'transparent', strokeColor: 'transparent', strokeWidth: 0, fontSize: 15 },
              layerId: activePage.activeLayerId,
            }),
        },
      ],
    },
    {
      id: 'help',
      label: 'Help',
      children: [
        { label: 'Keyboard Shortcuts...', icon: Keyboard, shortcut: 'F1', action: () => setShortcutsOpen(true) },
        { label: 'Template Gallery...', icon: Compass, action: () => setTemplatesOpen(true) },
        { divider: true },
        { label: 'About VC-Draw...', icon: Info, action: () => setAboutOpen(true) },
      ],
    },
  ];

  return (
    <div
      ref={menuBarRef}
      className="h-8 bg-slate-100 dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 flex items-center px-2 select-none z-40 text-xs"
    >
      {/* App Logo & Title */}
      <div className="flex items-center gap-1.5 mr-3 pr-3 border-r border-slate-300 dark:border-slate-700">
        <img src="./logo.svg" alt="VC-Draw" className="w-4 h-4 rounded-sm shrink-0" />
        <span className="font-bold text-slate-800 dark:text-slate-200 tracking-tight">
          VC-Draw
        </span>
        {isDirty && <span className="w-1.5 h-1.5 rounded-full bg-amber-500" title="Unsaved changes" />}
      </div>

      {/* Menus */}
      <div className="flex items-center gap-0.5">
        {menuItems.map((item) => {
          const isOpen = activeMenu === item.id;
          return (
            <div key={item.id} className="relative">
              <button
                onClick={() => setActiveMenu(isOpen ? null : item.id)}
                onMouseEnter={() => {
                  if (activeMenu !== null) setActiveMenu(item.id);
                }}
                className={`px-2.5 py-1 rounded text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-800 transition-colors ${
                  isOpen ? 'bg-slate-200 dark:bg-slate-800 font-medium' : ''
                }`}
              >
                {item.label}
              </button>

              {isOpen && (
                <div className="absolute left-0 top-full mt-1 w-56 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-md shadow-xl py-1 z-50">
                  {item.children?.map((sub, idx) => {
                    if ('divider' in sub && sub.divider) {
                      return (
                        <div
                          key={idx}
                          className="my-1 border-b border-slate-100 dark:border-slate-700"
                        />
                      );
                    }
                    const menuItem = sub as {
                      label?: string;
                      icon?: any;
                      shortcut?: string;
                      disabled?: boolean;
                      action?: () => void;
                    };
                    const Icon = menuItem.icon;
                    return (
                      <button
                        key={idx}
                        disabled={menuItem.disabled}
                        onClick={() => {
                          menuItem.action?.();
                          setActiveMenu(null);
                        }}
                        className="w-full px-3 py-1.5 flex items-center justify-between text-left hover:bg-blue-50 dark:hover:bg-blue-900/30 text-slate-700 dark:text-slate-200 disabled:opacity-40 disabled:pointer-events-none"
                      >
                        <span className="flex items-center gap-2">
                          {Icon && <Icon className="w-3.5 h-3.5 text-slate-400" />}
                          {!Icon && <span className="w-3.5" />}
                          {menuItem.label}
                        </span>
                        {menuItem.shortcut && (
                          <span className="text-[10px] text-slate-400 font-mono">
                            {menuItem.shortcut}
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Right status */}
      <div className="ml-auto flex items-center gap-3 text-[11px] text-slate-500">
        <span className="truncate max-w-[200px]" title={document.name}>
          {document.name}
        </span>
        <span className="px-1.5 py-0.5 rounded bg-emerald-100 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-400 font-medium text-[10px]">
          OFFLINE READY
        </span>
      </div>
    </div>
  );
};
