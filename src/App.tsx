import React, { useEffect } from 'react';
import { MenuBar } from './components/menu/MenuBar';
import { MainToolbar } from './components/toolbar/MainToolbar';
import { LeftSidebar } from './components/sidebar/LeftSidebar';
import { RightSidebar } from './components/sidebar/RightSidebar';
import { DiagramCanvas } from './components/canvas/DiagramCanvas';
import { BottomBar } from './components/bottombar/BottomBar';
import { WelcomeModal } from './components/dialogs/WelcomeModal';
import { TemplateGalleryModal } from './components/dialogs/TemplateGalleryModal';
import { ExportModal } from './components/dialogs/ExportModal';
import { ImportModal, ShortcutsModal } from './components/dialogs/ImportModal';
import { AboutModal } from './components/dialogs/AboutModal';
import { LayersModal, PageSetupModal } from './components/dialogs/LayersModal';
import { useDiagramStore } from './state/diagramStore';
import { useUIStore } from './state/uiStore';

export default function App() {
  const undo = useDiagramStore((s) => s.undo);
  const redo = useDiagramStore((s) => s.redo);
  const copySelected = useDiagramStore((s) => s.copySelected);
  const cutSelected = useDiagramStore((s) => s.cutSelected);
  const paste = useDiagramStore((s) => s.paste);
  const removeElements = useDiagramStore((s) => s.removeElements);
  const duplicateElements = useDiagramStore((s) => s.duplicateElements);
  const selectedIds = useDiagramStore((s) => s.selectedIds);
  const setSelectedIds = useDiagramStore((s) => s.setSelectedIds);
  const document = useDiagramStore((s) => s.document);
  const currentFilePath = useDiagramStore((s) => s.currentFilePath);
  const zoomIn = useDiagramStore((s) => s.zoomIn);
  const zoomOut = useDiagramStore((s) => s.zoomOut);
  const zoomToActual = useDiagramStore((s) => s.zoomToActual);
  const groupSelected = useDiagramStore((s) => s.groupSelected);
  const ungroupSelected = useDiagramStore((s) => s.ungroupSelected);

  const setShortcutsOpen = useUIStore((s) => s.setShortcutsOpen);
  const setExportOpen = useUIStore((s) => s.setExportOpen);
  const setImportOpen = useUIStore((s) => s.setImportOpen);
  const theme = useUIStore((s) => s.theme);

  // Apply dark mode class on mount
  useEffect(() => {
    if (theme === 'dark') {
      window.document.documentElement.classList.add('dark');
    } else {
      window.document.documentElement.classList.remove('dark');
    }
  }, [theme]);

  // Global Keyboard Shortcuts
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Do not trigger shortcuts when user is typing in input or textarea
      if (
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLTextAreaElement ||
        (e.target as HTMLElement).isContentEditable
      ) {
        return;
      }

      const isCtrl = e.ctrlKey || e.metaKey;

      if (isCtrl && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        if (e.shiftKey) redo();
        else undo();
      } else if (isCtrl && e.key.toLowerCase() === 'y') {
        e.preventDefault();
        redo();
      } else if (isCtrl && e.key.toLowerCase() === 'c') {
        if (selectedIds.length > 0) {
          e.preventDefault();
          copySelected();
        }
      } else if (isCtrl && e.key.toLowerCase() === 'x') {
        if (selectedIds.length > 0) {
          e.preventDefault();
          cutSelected();
        }
      } else if (isCtrl && e.key.toLowerCase() === 'v') {
        e.preventDefault();
        paste();
      } else if (isCtrl && e.key.toLowerCase() === 'd') {
        if (selectedIds.length > 0) {
          e.preventDefault();
          duplicateElements(selectedIds);
        }
      } else if (e.key === 'Delete' || e.key === 'Backspace') {
        if (selectedIds.length > 0) {
          e.preventDefault();
          removeElements(selectedIds);
        }
      } else if (isCtrl && e.key.toLowerCase() === 'a') {
        e.preventDefault();
        const activePage = document.pages[document.activePageIndex];
        if (activePage) {
          setSelectedIds(Object.keys(activePage.elements));
        }
      } else if (isCtrl && e.key.toLowerCase() === 'g') {
        e.preventDefault();
        if (e.shiftKey) ungroupSelected();
        else groupSelected();
      } else if (isCtrl && (e.key === '=' || e.key === '+')) {
        e.preventDefault();
        zoomIn();
      } else if (isCtrl && e.key === '-') {
        e.preventDefault();
        zoomOut();
      } else if (isCtrl && e.key === '0') {
        e.preventDefault();
        zoomToActual();
      } else if (isCtrl && e.key.toLowerCase() === 's') {
        e.preventDefault();
        const json = JSON.stringify(document, null, 2);
        if (window.electronAPI) {
          if (currentFilePath) {
            window.electronAPI.writeFile(currentFilePath, json);
          } else {
            window.electronAPI.saveFileDialog(json, { defaultPath: `${document.name}.vcdraw` }).then((res) => {
              if (res?.filePath) {
                useDiagramStore.getState().setCurrentFilePath(res.filePath);
                useDiagramStore.getState().markDirty(false);
              }
            });
          }
        } else {
          setExportOpen(true);
        }
      } else if (isCtrl && e.key.toLowerCase() === 'o') {
        e.preventDefault();
        setImportOpen(true);
      } else if (e.key === 'F1') {
        e.preventDefault();
        setShortcutsOpen(true);
      } else if (e.key === 'Escape') {
        setSelectedIds([]);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [selectedIds, document, currentFilePath]);

  return (
    <div className="h-screen w-screen flex flex-col overflow-hidden bg-slate-100 dark:bg-slate-950 text-slate-800 dark:text-slate-100 font-sans select-none">
      {/* 1. Top Menu Bar */}
      <MenuBar />

      {/* 2. Main Toolbar */}
      <MainToolbar />

      {/* 3. Central Application Workspace (Left Sidebar + Canvas + Right Inspector) */}
      <div className="flex-1 flex overflow-hidden relative">
        <LeftSidebar />
        <DiagramCanvas />
        <RightSidebar />
      </div>

      {/* 4. Bottom Workspace (Page tabs, Layers, Zoom, Document Status) */}
      <BottomBar />

      {/* Modals & Dialogs */}
      <WelcomeModal />
      <TemplateGalleryModal />
      <ExportModal />
      <ImportModal />
      <ShortcutsModal />
      <AboutModal />
      <LayersModal />
      <PageSetupModal />
    </div>
  );
}
