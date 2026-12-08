import { create } from 'zustand';
import {
  VCDrawDocument,
  DiagramPage,
  DiagramElement,
  DiagramLayer,
  ShapeStyle,
  ConnectorStyle,
  DiagramPoint,
} from '../types/diagram';
import { AutoLayoutEngine, AutoLayoutType } from '../diagram-engine/autoLayout';

export interface DiagramStore {
  document: VCDrawDocument;
  currentFilePath: string | null;
  isDirty: boolean;
  selectedIds: string[];
  hoveredId: string | null;
  clipboard: DiagramElement[];
  undoStack: VCDrawDocument[];
  redoStack: VCDrawDocument[];
  activeTool: 'select' | 'pan' | 'rectangle' | 'ellipse' | 'diamond' | 'connector' | 'text' | 'freehand';

  // Actions
  setDocument: (doc: VCDrawDocument, filePath?: string | null) => void;
  markDirty: (dirty?: boolean) => void;
  setCurrentFilePath: (path: string | null) => void;
  setSelectedIds: (ids: string[]) => void;
  setHoveredId: (id: string | null) => void;
  setActiveTool: (tool: DiagramStore['activeTool']) => void;

  // Snapshot for history
  takeSnapshot: () => void;
  undo: () => void;
  redo: () => void;
  canUndo: () => boolean;
  canRedo: () => boolean;

  // Element CRUD
  addElement: (element: DiagramElement) => void;
  addElements: (elements: DiagramElement[], selectId?: string) => void;
  updateElement: (id: string, updates: Partial<DiagramElement>) => void;
  updateElements: (updates: Array<{ id: string; updates: Partial<DiagramElement> }>) => void;
  removeElements: (ids: string[]) => void;
  duplicateElements: (ids: string[]) => void;
  applyAutoLayout: (type: AutoLayoutType) => void;

  // Ordering & Grouping
  bringToFront: (ids: string[]) => void;
  sendToBack: (ids: string[]) => void;
  bringForward: (ids: string[]) => void;
  sendBackward: (ids: string[]) => void;
  groupSelected: () => void;
  ungroupSelected: () => void;
  lockElements: (ids: string[], locked: boolean) => void;

  // Alignment & Distribution
  alignElements: (type: 'left' | 'center' | 'right' | 'top' | 'middle' | 'bottom') => void;
  distributeElements: (direction: 'horizontal' | 'vertical') => void;

  // Style update
  updateSelectedStyle: (styleUpdates: Partial<ShapeStyle & ConnectorStyle>) => void;

  // Clipboard
  copySelected: () => void;
  cutSelected: () => void;
  paste: (offset?: DiagramPoint) => void;

  // Page Management
  addPage: (name?: string) => void;
  deletePage: (pageIndex: number) => void;
  switchPage: (pageIndex: number) => void;
  renamePage: (pageIndex: number, newName: string) => void;
  duplicatePage: (pageIndex: number) => void;
  updatePageSettings: (settingsUpdates: Partial<DiagramPage['settings']>) => void;

  // Layer Management
  addLayer: (name?: string) => void;
  deleteLayer: (layerId: string) => void;
  setActiveLayer: (layerId: string) => void;
  toggleLayerVisibility: (layerId: string) => void;
  toggleLayerLock: (layerId: string) => void;
  renameLayer: (layerId: string, name: string) => void;

  // View state for active page
  setZoom: (zoom: number) => void;
  zoomIn: () => void;
  zoomOut: () => void;
  zoomToFit: (canvasWidth: number, canvasHeight: number) => void;
  zoomToActual: () => void;
  setViewOffset: (offset: DiagramPoint) => void;
  toggleGrid: () => void;
  toggleRulers: () => void;
  toggleGuides: () => void;

  // Clear / New
  newDocument: (name?: string) => void;
}

const createDefaultPage = (name = 'Page 1'): DiagramPage => {
  const defaultLayer: DiagramLayer = {
    id: 'layer-default',
    name: 'Background',
    visible: true,
    locked: false,
  };
  return {
    id: 'page-' + Math.random().toString(36).substring(2, 9),
    name,
    elements: {},
    rootElementIds: [],
    layers: [defaultLayer],
    activeLayerId: defaultLayer.id,
    settings: {
      width: 1920,
      height: 1080,
      gridSize: 10,
      gridColor: '#e2e8f0',
      backgroundColor: '#ffffff',
      showGrid: true,
      showRulers: true,
      showGuides: true,
      pageVisible: true,
      pageFormat: 'A4',
      orientation: 'landscape',
      zoom: 1,
      viewOffset: { x: 100, y: 100 },
    },
  };
};

const createInitialDocument = (name = 'Untitled Diagram'): VCDrawDocument => ({
  version: '1.0.0',
  id: 'doc-' + Math.random().toString(36).substring(2, 9),
  name,
  createdAt: Date.now(),
  updatedAt: Date.now(),
  pages: [createDefaultPage('Page 1')],
  activePageIndex: 0,
});

export const useDiagramStore = create<DiagramStore>((set, get) => ({
  document: createInitialDocument(),
  currentFilePath: null,
  isDirty: false,
  selectedIds: [],
  hoveredId: null,
  clipboard: [],
  undoStack: [],
  redoStack: [],
  activeTool: 'select',

  setDocument: (doc, filePath = null) => {
    set({
      document: doc,
      currentFilePath: filePath,
      isDirty: false,
      selectedIds: [],
      hoveredId: null,
      undoStack: [],
      redoStack: [],
    });
  },

  markDirty: (dirty = true) => set({ isDirty: dirty }),
  setCurrentFilePath: (path) => set({ currentFilePath: path }),
  setSelectedIds: (ids) => set({ selectedIds: ids }),
  setHoveredId: (id) => set({ hoveredId: id }),
  setActiveTool: (tool) => set({ activeTool: tool }),

  takeSnapshot: () => {
    const { document, undoStack } = get();
    // Keep last 40 history steps
    const newStack = [...undoStack, JSON.parse(JSON.stringify(document))].slice(-40);
    set({ undoStack: newStack, redoStack: [], isDirty: true });
  },

  undo: () => {
    const { undoStack, redoStack, document } = get();
    if (undoStack.length === 0) return;
    const previous = undoStack[undoStack.length - 1];
    const newUndo = undoStack.slice(0, undoStack.length - 1);
    const newRedo = [JSON.parse(JSON.stringify(document)), ...redoStack];
    set({
      document: previous,
      undoStack: newUndo,
      redoStack: newRedo,
      selectedIds: [],
      isDirty: true,
    });
  },

  redo: () => {
    const { undoStack, redoStack, document } = get();
    if (redoStack.length === 0) return;
    const next = redoStack[0];
    const newRedo = redoStack.slice(1);
    const newUndo = [...undoStack, JSON.parse(JSON.stringify(document))];
    set({
      document: next,
      undoStack: newUndo,
      redoStack: newRedo,
      selectedIds: [],
      isDirty: true,
    });
  },

  canUndo: () => get().undoStack.length > 0,
  canRedo: () => get().redoStack.length > 0,

  addElement: (element) => {
    get().takeSnapshot();
    const doc = get().document;
    const page = doc.pages[doc.activePageIndex];
    if (!page) return;

    const newElements = { ...page.elements, [element.id]: element };
    const newRootIds = [...page.rootElementIds, element.id];

    const updatedPages = [...doc.pages];
    updatedPages[doc.activePageIndex] = {
      ...page,
      elements: newElements,
      rootElementIds: newRootIds,
    };

    set({
      document: { ...doc, pages: updatedPages, updatedAt: Date.now() },
      selectedIds: [element.id],
      isDirty: true,
    });
  },

  addElements: (elements, selectId) => {
    get().takeSnapshot();
    const doc = get().document;
    const page = doc.pages[doc.activePageIndex];
    if (!page) return;

    const newElements = { ...page.elements };
    const newRootIds = [...page.rootElementIds];
    elements.forEach((el) => {
      newElements[el.id] = el;
      if (!newRootIds.includes(el.id)) {
        newRootIds.push(el.id);
      }
    });

    const updatedPages = [...doc.pages];
    updatedPages[doc.activePageIndex] = {
      ...page,
      elements: newElements,
      rootElementIds: newRootIds,
    };

    set({
      document: { ...doc, pages: updatedPages, updatedAt: Date.now() },
      selectedIds: selectId ? [selectId] : elements.map((e) => e.id),
      isDirty: true,
    });
  },

  applyAutoLayout: (type) => {
    const doc = get().document;
    const page = doc.pages[doc.activePageIndex];
    if (!page) return;

    const updates = AutoLayoutEngine.layout(page.elements, type);
    if (updates.length > 0) {
      get().takeSnapshot();
      get().updateElements(updates);
    }
  },

  updateElement: (id, updates) => {
    const doc = get().document;
    const page = doc.pages[doc.activePageIndex];
    if (!page || !page.elements[id]) return;

    const updatedElement = { ...page.elements[id], ...updates };
    const newElements = { ...page.elements, [id]: updatedElement };

    const updatedPages = [...doc.pages];
    updatedPages[doc.activePageIndex] = {
      ...page,
      elements: newElements,
    };

    set({
      document: { ...doc, pages: updatedPages, updatedAt: Date.now() },
      isDirty: true,
    });
  },

  updateElements: (updatesList) => {
    const doc = get().document;
    const page = doc.pages[doc.activePageIndex];
    if (!page) return;

    const newElements = { ...page.elements };
    for (const { id, updates } of updatesList) {
      if (newElements[id]) {
        newElements[id] = { ...newElements[id], ...updates };
      }
    }

    const updatedPages = [...doc.pages];
    updatedPages[doc.activePageIndex] = {
      ...page,
      elements: newElements,
    };

    set({
      document: { ...doc, pages: updatedPages, updatedAt: Date.now() },
      isDirty: true,
    });
  },

  removeElements: (ids) => {
    if (ids.length === 0) return;
    get().takeSnapshot();
    const doc = get().document;
    const page = doc.pages[doc.activePageIndex];
    if (!page) return;

    const idSet = new Set(ids);
    const newElements = { ...page.elements };
    for (const id of ids) {
      delete newElements[id];
    }
    const newRootIds = page.rootElementIds.filter((id) => !idSet.has(id));

    // Also remove connectors attached to deleted elements
    for (const [key, el] of Object.entries(newElements)) {
      if (el.type === 'connector' && ((el.sourceId && idSet.has(el.sourceId)) || (el.targetId && idSet.has(el.targetId)))) {
        delete newElements[key];
      }
    }

    const updatedPages = [...doc.pages];
    updatedPages[doc.activePageIndex] = {
      ...page,
      elements: newElements,
      rootElementIds: newRootIds.filter((id) => newElements[id]),
    };

    set({
      document: { ...doc, pages: updatedPages, updatedAt: Date.now() },
      selectedIds: [],
      isDirty: true,
    });
  },

  duplicateElements: (ids) => {
    if (ids.length === 0) return;
    get().takeSnapshot();
    const doc = get().document;
    const page = doc.pages[doc.activePageIndex];
    if (!page) return;

    const newElements = { ...page.elements };
    const newRootIds = [...page.rootElementIds];
    const newSelected: string[] = [];

    for (const id of ids) {
      const orig = page.elements[id];
      if (!orig) continue;
      const newId = 'elem-' + Math.random().toString(36).substring(2, 9);
      const cloned: DiagramElement = JSON.parse(JSON.stringify(orig));
      cloned.id = newId;
      cloned.bounds.x += 20;
      cloned.bounds.y += 20;
      newElements[newId] = cloned;
      newRootIds.push(newId);
      newSelected.push(newId);
    }

    const updatedPages = [...doc.pages];
    updatedPages[doc.activePageIndex] = {
      ...page,
      elements: newElements,
      rootElementIds: newRootIds,
    };

    set({
      document: { ...doc, pages: updatedPages, updatedAt: Date.now() },
      selectedIds: newSelected,
      isDirty: true,
    });
  },

  bringToFront: (ids) => {
    const doc = get().document;
    const page = doc.pages[doc.activePageIndex];
    if (!page || ids.length === 0) return;
    get().takeSnapshot();

    const idSet = new Set(ids);
    const nonSelected = page.rootElementIds.filter((id) => !idSet.has(id));
    const selected = page.rootElementIds.filter((id) => idSet.has(id));
    const updatedPages = [...doc.pages];
    updatedPages[doc.activePageIndex] = {
      ...page,
      rootElementIds: [...nonSelected, ...selected],
    };
    set({ document: { ...doc, pages: updatedPages }, isDirty: true });
  },

  sendToBack: (ids) => {
    const doc = get().document;
    const page = doc.pages[doc.activePageIndex];
    if (!page || ids.length === 0) return;
    get().takeSnapshot();

    const idSet = new Set(ids);
    const nonSelected = page.rootElementIds.filter((id) => !idSet.has(id));
    const selected = page.rootElementIds.filter((id) => idSet.has(id));
    const updatedPages = [...doc.pages];
    updatedPages[doc.activePageIndex] = {
      ...page,
      rootElementIds: [...selected, ...nonSelected],
    };
    set({ document: { ...doc, pages: updatedPages }, isDirty: true });
  },

  bringForward: (ids) => {
    const doc = get().document;
    const page = doc.pages[doc.activePageIndex];
    if (!page || ids.length === 0) return;
    get().takeSnapshot();

    const arr = [...page.rootElementIds];
    for (let i = arr.length - 2; i >= 0; i--) {
      if (ids.includes(arr[i]) && !ids.includes(arr[i + 1])) {
        const temp = arr[i];
        arr[i] = arr[i + 1];
        arr[i + 1] = temp;
      }
    }
    const updatedPages = [...doc.pages];
    updatedPages[doc.activePageIndex] = { ...page, rootElementIds: arr };
    set({ document: { ...doc, pages: updatedPages }, isDirty: true });
  },

  sendBackward: (ids) => {
    const doc = get().document;
    const page = doc.pages[doc.activePageIndex];
    if (!page || ids.length === 0) return;
    get().takeSnapshot();

    const arr = [...page.rootElementIds];
    for (let i = 1; i < arr.length; i++) {
      if (ids.includes(arr[i]) && !ids.includes(arr[i - 1])) {
        const temp = arr[i];
        arr[i] = arr[i - 1];
        arr[i - 1] = temp;
      }
    }
    const updatedPages = [...doc.pages];
    updatedPages[doc.activePageIndex] = { ...page, rootElementIds: arr };
    set({ document: { ...doc, pages: updatedPages }, isDirty: true });
  },

  groupSelected: () => {
    const { selectedIds } = get();
    if (selectedIds.length < 2) return;
    get().takeSnapshot();
    const doc = get().document;
    const page = doc.pages[doc.activePageIndex];
    if (!page) return;

    // Calculate bounding box of selected
    let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
    for (const id of selectedIds) {
      const el = page.elements[id];
      if (!el) continue;
      minX = Math.min(minX, el.bounds.x);
      minY = Math.min(minY, el.bounds.y);
      maxX = Math.max(maxX, el.bounds.x + el.bounds.width);
      maxY = Math.max(maxY, el.bounds.y + el.bounds.height);
    }

    const groupId = 'group-' + Math.random().toString(36).substring(2, 9);
    const groupElement: DiagramElement = {
      id: groupId,
      type: 'group',
      label: '',
      bounds: {
        x: minX,
        y: minY,
        width: maxX - minX,
        height: maxY - minY,
      },
      style: {
        fillColor: 'transparent',
        strokeColor: 'transparent',
        strokeWidth: 0,
      },
      layerId: page.activeLayerId,
      childIds: [...selectedIds],
    };

    const newElements = { ...page.elements, [groupId]: groupElement };
    for (const id of selectedIds) {
      if (newElements[id]) {
        newElements[id] = { ...newElements[id], parentId: groupId };
      }
    }

    const newRootIds = page.rootElementIds.filter((id) => !selectedIds.includes(id));
    newRootIds.push(groupId);

    const updatedPages = [...doc.pages];
    updatedPages[doc.activePageIndex] = {
      ...page,
      elements: newElements,
      rootElementIds: newRootIds,
    };

    set({
      document: { ...doc, pages: updatedPages },
      selectedIds: [groupId],
      isDirty: true,
    });
  },

  ungroupSelected: () => {
    const { selectedIds } = get();
    if (selectedIds.length === 0) return;
    get().takeSnapshot();
    const doc = get().document;
    const page = doc.pages[doc.activePageIndex];
    if (!page) return;

    const newElements = { ...page.elements };
    let newRootIds = [...page.rootElementIds];
    const newlySelected: string[] = [];

    for (const id of selectedIds) {
      const el = newElements[id];
      if (el && el.type === 'group' && el.childIds) {
        for (const childId of el.childIds) {
          if (newElements[childId]) {
            newElements[childId] = { ...newElements[childId], parentId: undefined };
            newRootIds.push(childId);
            newlySelected.push(childId);
          }
        }
        delete newElements[id];
        newRootIds = newRootIds.filter((rid) => rid !== id);
      }
    }

    const updatedPages = [...doc.pages];
    updatedPages[doc.activePageIndex] = {
      ...page,
      elements: newElements,
      rootElementIds: newRootIds,
    };

    set({
      document: { ...doc, pages: updatedPages },
      selectedIds: newlySelected,
      isDirty: true,
    });
  },

  lockElements: (ids, locked) => {
    if (ids.length === 0) return;
    get().takeSnapshot();
    const doc = get().document;
    const page = doc.pages[doc.activePageIndex];
    if (!page) return;

    const newElements = { ...page.elements };
    for (const id of ids) {
      if (newElements[id]) {
        newElements[id] = { ...newElements[id], locked };
      }
    }

    const updatedPages = [...doc.pages];
    updatedPages[doc.activePageIndex] = { ...page, elements: newElements };
    set({ document: { ...doc, pages: updatedPages }, isDirty: true });
  },

  alignElements: (type) => {
    const { selectedIds } = get();
    if (selectedIds.length < 2) return;
    get().takeSnapshot();
    const doc = get().document;
    const page = doc.pages[doc.activePageIndex];
    if (!page) return;

    const selectedElements = selectedIds.map((id) => page.elements[id]).filter(Boolean);
    if (selectedElements.length < 2) return;

    const newElements = { ...page.elements };
    let minX = Math.min(...selectedElements.map((el) => el.bounds.x));
    let maxX = Math.max(...selectedElements.map((el) => el.bounds.x + el.bounds.width));
    let minY = Math.min(...selectedElements.map((el) => el.bounds.y));
    let maxY = Math.max(...selectedElements.map((el) => el.bounds.y + el.bounds.height));
    let centerX = (minX + maxX) / 2;
    let centerY = (minY + maxY) / 2;

    for (const el of selectedElements) {
      const b = { ...el.bounds };
      if (type === 'left') b.x = minX;
      else if (type === 'center') b.x = centerX - b.width / 2;
      else if (type === 'right') b.x = maxX - b.width;
      else if (type === 'top') b.y = minY;
      else if (type === 'middle') b.y = centerY - b.height / 2;
      else if (type === 'bottom') b.y = maxY - b.height;

      newElements[el.id] = { ...el, bounds: b };
    }

    const updatedPages = [...doc.pages];
    updatedPages[doc.activePageIndex] = { ...page, elements: newElements };
    set({ document: { ...doc, pages: updatedPages }, isDirty: true });
  },

  distributeElements: (direction) => {
    const { selectedIds } = get();
    if (selectedIds.length < 3) return;
    get().takeSnapshot();
    const doc = get().document;
    const page = doc.pages[doc.activePageIndex];
    if (!page) return;

    const items = selectedIds
      .map((id) => page.elements[id])
      .filter(Boolean)
      .sort((a, b) => (direction === 'horizontal' ? a.bounds.x - b.bounds.x : a.bounds.y - b.bounds.y));

    const first = items[0];
    const last = items[items.length - 1];
    const newElements = { ...page.elements };

    if (direction === 'horizontal') {
      const totalSpan = last.bounds.x + last.bounds.width - first.bounds.x;
      const totalWidths = items.reduce((sum, item) => sum + item.bounds.width, 0);
      const gap = (totalSpan - totalWidths) / (items.length - 1);
      let curX = first.bounds.x;
      for (const item of items) {
        newElements[item.id] = { ...item, bounds: { ...item.bounds, x: curX } };
        curX += item.bounds.width + gap;
      }
    } else {
      const totalSpan = last.bounds.y + last.bounds.height - first.bounds.y;
      const totalHeights = items.reduce((sum, item) => sum + item.bounds.height, 0);
      const gap = (totalSpan - totalHeights) / (items.length - 1);
      let curY = first.bounds.y;
      for (const item of items) {
        newElements[item.id] = { ...item, bounds: { ...item.bounds, y: curY } };
        curY += item.bounds.height + gap;
      }
    }

    const updatedPages = [...doc.pages];
    updatedPages[doc.activePageIndex] = { ...page, elements: newElements };
    set({ document: { ...doc, pages: updatedPages }, isDirty: true });
  },

  updateSelectedStyle: (styleUpdates) => {
    const { selectedIds } = get();
    if (selectedIds.length === 0) return;
    get().takeSnapshot();
    const doc = get().document;
    const page = doc.pages[doc.activePageIndex];
    if (!page) return;

    const newElements = { ...page.elements };
    for (const id of selectedIds) {
      if (newElements[id]) {
        newElements[id] = {
          ...newElements[id],
          style: {
            ...newElements[id].style,
            ...styleUpdates,
          },
        };
      }
    }

    const updatedPages = [...doc.pages];
    updatedPages[doc.activePageIndex] = { ...page, elements: newElements };
    set({ document: { ...doc, pages: updatedPages }, isDirty: true });
  },

  copySelected: () => {
    const { selectedIds, document } = get();
    const page = document.pages[document.activePageIndex];
    if (!page || selectedIds.length === 0) return;
    const copied = selectedIds.map((id) => page.elements[id]).filter(Boolean);
    set({ clipboard: JSON.parse(JSON.stringify(copied)) });
  },

  cutSelected: () => {
    get().copySelected();
    get().removeElements(get().selectedIds);
  },

  paste: (offset = { x: 30, y: 30 }) => {
    const { clipboard } = get();
    if (clipboard.length === 0) return;
    get().takeSnapshot();
    const doc = get().document;
    const page = doc.pages[doc.activePageIndex];
    if (!page) return;

    const newElements = { ...page.elements };
    const newRootIds = [...page.rootElementIds];
    const newSelected: string[] = [];
    const idMap: Record<string, string> = {};

    // First pass: generate new IDs
    for (const el of clipboard) {
      const newId = 'elem-' + Math.random().toString(36).substring(2, 9);
      idMap[el.id] = newId;
      newSelected.push(newId);
    }

    // Second pass: clone elements with offset and remap connector targets
    for (const el of clipboard) {
      const cloned: DiagramElement = JSON.parse(JSON.stringify(el));
      cloned.id = idMap[el.id];
      cloned.bounds.x += offset.x;
      cloned.bounds.y += offset.y;
      if (cloned.sourceId && idMap[cloned.sourceId]) {
        cloned.sourceId = idMap[cloned.sourceId];
      }
      if (cloned.targetId && idMap[cloned.targetId]) {
        cloned.targetId = idMap[cloned.targetId];
      }
      newElements[cloned.id] = cloned;
      newRootIds.push(cloned.id);
    }

    const updatedPages = [...doc.pages];
    updatedPages[doc.activePageIndex] = {
      ...page,
      elements: newElements,
      rootElementIds: newRootIds,
    };

    set({
      document: { ...doc, pages: updatedPages },
      selectedIds: newSelected,
      isDirty: true,
    });
  },

  addPage: (name) => {
    get().takeSnapshot();
    const doc = get().document;
    const pageNumber = doc.pages.length + 1;
    const newPage = createDefaultPage(name || `Page ${pageNumber}`);
    const updatedPages = [...doc.pages, newPage];
    set({
      document: { ...doc, pages: updatedPages },
      isDirty: true,
    });
    get().switchPage(updatedPages.length - 1);
  },

  deletePage: (pageIndex) => {
    const doc = get().document;
    if (doc.pages.length <= 1) return; // Cannot delete last page
    get().takeSnapshot();
    const updatedPages = doc.pages.filter((_, idx) => idx !== pageIndex);
    const newActiveIndex = Math.min(doc.activePageIndex, updatedPages.length - 1);
    set({
      document: { ...doc, pages: updatedPages, activePageIndex: newActiveIndex },
      selectedIds: [],
      isDirty: true,
    });
  },

  switchPage: (pageIndex) => {
    const doc = get().document;
    if (pageIndex < 0 || pageIndex >= doc.pages.length) return;
    set({
      document: { ...doc, activePageIndex: pageIndex },
      selectedIds: [],
      hoveredId: null,
    });
  },

  renamePage: (pageIndex, newName) => {
    const doc = get().document;
    if (!doc.pages[pageIndex]) return;
    get().takeSnapshot();
    const updatedPages = [...doc.pages];
    updatedPages[pageIndex] = { ...updatedPages[pageIndex], name: newName };
    set({ document: { ...doc, pages: updatedPages }, isDirty: true });
  },

  duplicatePage: (pageIndex) => {
    const doc = get().document;
    const pageToClone = doc.pages[pageIndex];
    if (!pageToClone) return;
    get().takeSnapshot();
    const clonedPage: DiagramPage = JSON.parse(JSON.stringify(pageToClone));
    clonedPage.id = 'page-' + Math.random().toString(36).substring(2, 9);
    clonedPage.name = `${pageToClone.name} (Copy)`;
    const updatedPages = [...doc.pages, clonedPage];
    set({
      document: { ...doc, pages: updatedPages },
      isDirty: true,
    });
  },

  updatePageSettings: (settingsUpdates) => {
    const doc = get().document;
    const page = doc.pages[doc.activePageIndex];
    if (!page) return;
    const updatedPages = [...doc.pages];
    updatedPages[doc.activePageIndex] = {
      ...page,
      settings: { ...page.settings, ...settingsUpdates },
    };
    set({ document: { ...doc, pages: updatedPages }, isDirty: true });
  },

  addLayer: (name) => {
    const doc = get().document;
    const page = doc.pages[doc.activePageIndex];
    if (!page) return;
    get().takeSnapshot();
    const newLayer: DiagramLayer = {
      id: 'layer-' + Math.random().toString(36).substring(2, 9),
      name: name || `Layer ${page.layers.length + 1}`,
      visible: true,
      locked: false,
    };
    const updatedPages = [...doc.pages];
    updatedPages[doc.activePageIndex] = {
      ...page,
      layers: [...page.layers, newLayer],
      activeLayerId: newLayer.id,
    };
    set({ document: { ...doc, pages: updatedPages }, isDirty: true });
  },

  deleteLayer: (layerId) => {
    const doc = get().document;
    const page = doc.pages[doc.activePageIndex];
    if (!page || page.layers.length <= 1) return;
    get().takeSnapshot();

    const remainingLayers = page.layers.filter((l) => l.id !== layerId);
    const targetLayerId = remainingLayers[0].id;

    // Move any elements on this layer to the first remaining layer
    const newElements = { ...page.elements };
    for (const [key, el] of Object.entries(newElements)) {
      if (el.layerId === layerId) {
        newElements[key] = { ...el, layerId: targetLayerId };
      }
    }

    const updatedPages = [...doc.pages];
    updatedPages[doc.activePageIndex] = {
      ...page,
      layers: remainingLayers,
      activeLayerId: targetLayerId,
      elements: newElements,
    };
    set({ document: { ...doc, pages: updatedPages }, isDirty: true });
  },

  setActiveLayer: (layerId) => {
    const doc = get().document;
    const page = doc.pages[doc.activePageIndex];
    if (!page) return;
    const updatedPages = [...doc.pages];
    updatedPages[doc.activePageIndex] = { ...page, activeLayerId: layerId };
    set({ document: { ...doc, pages: updatedPages } });
  },

  toggleLayerVisibility: (layerId) => {
    const doc = get().document;
    const page = doc.pages[doc.activePageIndex];
    if (!page) return;
    const updatedPages = [...doc.pages];
    updatedPages[doc.activePageIndex] = {
      ...page,
      layers: page.layers.map((l) => (l.id === layerId ? { ...l, visible: !l.visible } : l)),
    };
    set({ document: { ...doc, pages: updatedPages }, isDirty: true });
  },

  toggleLayerLock: (layerId) => {
    const doc = get().document;
    const page = doc.pages[doc.activePageIndex];
    if (!page) return;
    const updatedPages = [...doc.pages];
    updatedPages[doc.activePageIndex] = {
      ...page,
      layers: page.layers.map((l) => (l.id === layerId ? { ...l, locked: !l.locked } : l)),
    };
    set({ document: { ...doc, pages: updatedPages }, isDirty: true });
  },

  renameLayer: (layerId, name) => {
    const doc = get().document;
    const page = doc.pages[doc.activePageIndex];
    if (!page) return;
    const updatedPages = [...doc.pages];
    updatedPages[doc.activePageIndex] = {
      ...page,
      layers: page.layers.map((l) => (l.id === layerId ? { ...l, name } : l)),
    };
    set({ document: { ...doc, pages: updatedPages }, isDirty: true });
  },

  setZoom: (zoom) => {
    const clamped = Math.max(0.1, Math.min(5, zoom));
    get().updatePageSettings({ zoom: clamped });
  },

  zoomIn: () => {
    const doc = get().document;
    const page = doc.pages[doc.activePageIndex];
    if (!page) return;
    get().setZoom(page.settings.zoom * 1.2);
  },

  zoomOut: () => {
    const doc = get().document;
    const page = doc.pages[doc.activePageIndex];
    if (!page) return;
    get().setZoom(page.settings.zoom / 1.2);
  },

  zoomToFit: (canvasWidth, canvasHeight) => {
    const doc = get().document;
    const page = doc.pages[doc.activePageIndex];
    if (!page) return;
    const elements = Object.values(page.elements);
    if (elements.length === 0) {
      get().setZoom(1);
      get().setViewOffset({ x: 100, y: 100 });
      return;
    }

    let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
    for (const el of elements) {
      minX = Math.min(minX, el.bounds.x);
      minY = Math.min(minY, el.bounds.y);
      maxX = Math.max(maxX, el.bounds.x + el.bounds.width);
      maxY = Math.max(maxY, el.bounds.y + el.bounds.height);
    }

    const contentWidth = Math.max(100, maxX - minX + 80);
    const contentHeight = Math.max(100, maxY - minY + 80);
    const zoomX = (canvasWidth - 80) / contentWidth;
    const zoomY = (canvasHeight - 80) / contentHeight;
    const fitZoom = Math.min(Math.max(0.2, Math.min(zoomX, zoomY)), 2);

    get().setZoom(fitZoom);
    get().setViewOffset({
      x: (canvasWidth - (maxX - minX) * fitZoom) / 2 - minX * fitZoom,
      y: (canvasHeight - (maxY - minY) * fitZoom) / 2 - minY * fitZoom,
    });
  },

  zoomToActual: () => {
    get().setZoom(1);
  },

  setViewOffset: (offset) => {
    get().updatePageSettings({ viewOffset: offset });
  },

  toggleGrid: () => {
    const doc = get().document;
    const page = doc.pages[doc.activePageIndex];
    if (!page) return;
    get().updatePageSettings({ showGrid: !page.settings.showGrid });
  },

  toggleRulers: () => {
    const doc = get().document;
    const page = doc.pages[doc.activePageIndex];
    if (!page) return;
    get().updatePageSettings({ showRulers: !page.settings.showRulers });
  },

  toggleGuides: () => {
    const doc = get().document;
    const page = doc.pages[doc.activePageIndex];
    if (!page) return;
    get().updatePageSettings({ showGuides: !page.settings.showGuides });
  },

  newDocument: (name = 'Untitled Diagram') => {
    set({
      document: createInitialDocument(name),
      currentFilePath: null,
      isDirty: false,
      selectedIds: [],
      hoveredId: null,
      clipboard: [],
      undoStack: [],
      redoStack: [],
    });
  },
}));
