import { create } from 'zustand';

export type SidebarTab = 'shapes' | 'scratchpad' | 'custom';
export type InspectorTab = 'style' | 'text' | 'arrange' | 'properties';
export type ThemeMode = 'light' | 'dark' | 'system';

export interface ScratchpadItem {
  id: string;
  name: string;
  shapeType: string;
  width: number;
  height: number;
  label: string;
  style: any;
  previewSvg?: string;
}

export interface CustomShapeLibrary {
  id: string;
  name: string;
  items: ScratchpadItem[];
}

export interface UIStore {
  theme: ThemeMode;
  activeSidebarTab: SidebarTab;
  activeInspectorTab: InspectorTab;
  leftSidebarOpen: boolean;
  rightSidebarOpen: boolean;
  bottomBarOpen: boolean;
  searchQuery: string;
  selectedCategory: string;
  scratchpadItems: ScratchpadItem[];
  customLibraries: CustomShapeLibrary[];

  // Workspace Mode (Diagram vs Whiteboard)
  workspaceMode: 'diagram' | 'whiteboard';
  whiteboardTool: 'select' | 'pen' | 'highlighter' | 'eraser' | 'sticky' | 'laser';
  penColor: string;
  penWidth: number;
  stickyColor: string;

  // Dialogs
  welcomeOpen: boolean;
  templatesOpen: boolean;
  exportOpen: boolean;
  importOpen: boolean;
  shortcutsOpen: boolean;
  aboutOpen: boolean;
  pageSetupOpen: boolean;
  layersOpen: boolean;

  // Actions
  setTheme: (theme: ThemeMode) => void;
  setActiveSidebarTab: (tab: SidebarTab) => void;
  setActiveInspectorTab: (tab: InspectorTab) => void;
  toggleLeftSidebar: () => void;
  toggleRightSidebar: () => void;
  toggleBottomBar: () => void;
  setSearchQuery: (query: string) => void;
  setSelectedCategory: (cat: string) => void;

  addToScratchpad: (item: Omit<ScratchpadItem, 'id'>) => void;
  removeFromScratchpad: (id: string) => void;
  createCustomLibrary: (name: string) => void;
  deleteCustomLibrary: (id: string) => void;
  addToCustomLibrary: (libId: string, item: Omit<ScratchpadItem, 'id'>) => void;

  setWelcomeOpen: (open: boolean) => void;
  setTemplatesOpen: (open: boolean) => void;
  setExportOpen: (open: boolean) => void;
  setImportOpen: (open: boolean) => void;
  setShortcutsOpen: (open: boolean) => void;
  setAboutOpen: (open: boolean) => void;
  setPageSetupOpen: (open: boolean) => void;
  setLayersOpen: (open: boolean) => void;

  setWorkspaceMode: (mode: 'diagram' | 'whiteboard') => void;
  setWhiteboardTool: (tool: 'select' | 'pen' | 'highlighter' | 'eraser' | 'sticky' | 'laser') => void;
  setPenColor: (color: string) => void;
  setPenWidth: (width: number) => void;
  setStickyColor: (color: string) => void;
}

export const useUIStore = create<UIStore>((set) => ({
  theme: 'light',
  activeSidebarTab: 'shapes',
  activeInspectorTab: 'style',
  leftSidebarOpen: true,
  rightSidebarOpen: true,
  bottomBarOpen: true,
  searchQuery: '',
  selectedCategory: 'all',
  scratchpadItems: [],
  customLibraries: [],

  workspaceMode: 'diagram',
  whiteboardTool: 'pen',
  penColor: '#2563eb',
  penWidth: 3,
  stickyColor: '#fef08a',

  welcomeOpen: true,
  templatesOpen: false,
  exportOpen: false,
  importOpen: false,
  shortcutsOpen: false,
  aboutOpen: false,
  pageSetupOpen: false,
  layersOpen: false,

  setTheme: (theme) => {
    if (theme === 'dark') {
      document.documentElement.classList.add('dark');
    } else if (theme === 'light') {
      document.documentElement.classList.remove('dark');
    } else {
      if (window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches) {
        document.documentElement.classList.add('dark');
      } else {
        document.documentElement.classList.remove('dark');
      }
    }
    set({ theme });
  },

  setActiveSidebarTab: (tab) => set({ activeSidebarTab: tab }),
  setActiveInspectorTab: (tab) => set({ activeInspectorTab: tab }),
  toggleLeftSidebar: () => set((s) => ({ leftSidebarOpen: !s.leftSidebarOpen })),
  toggleRightSidebar: () => set((s) => ({ rightSidebarOpen: !s.rightSidebarOpen })),
  toggleBottomBar: () => set((s) => ({ bottomBarOpen: !s.bottomBarOpen })),
  setSearchQuery: (query) => set({ searchQuery: query }),
  setSelectedCategory: (cat) => set({ selectedCategory: cat }),

  addToScratchpad: (item) =>
    set((s) => ({
      scratchpadItems: [
        ...s.scratchpadItems,
        { ...item, id: 'sp-' + Math.random().toString(36).substring(2, 9) },
      ],
    })),

  removeFromScratchpad: (id) =>
    set((s) => ({
      scratchpadItems: s.scratchpadItems.filter((i) => i.id !== id),
    })),

  createCustomLibrary: (name) =>
    set((s) => ({
      customLibraries: [
        ...s.customLibraries,
        {
          id: 'custom-lib-' + Math.random().toString(36).substring(2, 9),
          name,
          items: [],
        },
      ],
    })),

  deleteCustomLibrary: (id) =>
    set((s) => ({
      customLibraries: s.customLibraries.filter((l) => l.id !== id),
    })),

  addToCustomLibrary: (libId, item) =>
    set((s) => ({
      customLibraries: s.customLibraries.map((lib) =>
        lib.id === libId
          ? {
              ...lib,
              items: [
                ...lib.items,
                { ...item, id: 'custom-item-' + Math.random().toString(36).substring(2, 9) },
              ],
            }
          : lib
      ),
    })),

  setWelcomeOpen: (open) => set({ welcomeOpen: open }),
  setTemplatesOpen: (open) => set({ templatesOpen: open }),
  setExportOpen: (open) => set({ exportOpen: open }),
  setImportOpen: (open) => set({ importOpen: open }),
  setShortcutsOpen: (open) => set({ shortcutsOpen: open }),
  setAboutOpen: (open) => set({ aboutOpen: open }),
  setPageSetupOpen: (open) => set({ pageSetupOpen: open }),
  setLayersOpen: (open) => set({ layersOpen: open }),

  setWorkspaceMode: (mode) => set({ workspaceMode: mode }),
  setWhiteboardTool: (tool) => set({ whiteboardTool: tool }),
  setPenColor: (color) => set({ penColor: color }),
  setPenWidth: (width) => set({ penWidth: width }),
  setStickyColor: (color) => set({ stickyColor: color }),
}));
