import React, { useState, useMemo } from 'react';
import {
  Search,
  Plus,
  Trash2,
  Bookmark,
  Boxes,
  Shapes,
  FolderOpen,
  ChevronDown,
  ChevronRight,
  X,
} from 'lucide-react';
import { useUIStore, SidebarTab } from '../../state/uiStore';
import { useDiagramStore } from '../../state/diagramStore';
import { SHAPE_LIBRARIES } from '../../libraries/shapeCategories';
import { LibraryItem } from '../../types/diagram';

export const LeftSidebar: React.FC = () => {
  const activeTab = useUIStore((s) => s.activeSidebarTab);
  const setActiveTab = useUIStore((s) => s.setActiveSidebarTab);
  const leftSidebarOpen = useUIStore((s) => s.leftSidebarOpen);
  const searchQuery = useUIStore((s) => s.searchQuery);
  const setSearchQuery = useUIStore((s) => s.setSearchQuery);
  const scratchpadItems = useUIStore((s) => s.scratchpadItems);
  const removeFromScratchpad = useUIStore((s) => s.removeFromScratchpad);
  const customLibraries = useUIStore((s) => s.customLibraries);
  const createCustomLibrary = useUIStore((s) => s.createCustomLibrary);

  const document = useDiagramStore((s) => s.document);
  const selectedIds = useDiagramStore((s) => s.selectedIds);
  const addToScratchpad = useUIStore((s) => s.addToScratchpad);

  const [expandedCategories, setExpandedCategories] = useState<Record<string, boolean>>({
    general: true,
    flowchart: true,
  });
  const [newLibName, setNewLibName] = useState('');
  const [showAddLib, setShowAddLib] = useState(false);

  const toggleCategory = (id: string) => {
    setExpandedCategories((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const filteredLibraries = useMemo(() => {
    if (!searchQuery.trim()) return SHAPE_LIBRARIES;
    const q = searchQuery.toLowerCase();

    return SHAPE_LIBRARIES.map((lib) => ({
      ...lib,
      items: lib.items.filter(
        (item) =>
          item.name.toLowerCase().includes(q) ||
          item.tags.some((t) => t.toLowerCase().includes(q)) ||
          item.category.toLowerCase().includes(q)
      ),
    })).filter((lib) => lib.items.length > 0);
  }, [searchQuery]);

  const handleDragStart = (e: React.DragEvent, item: LibraryItem) => {
    e.dataTransfer.setData('application/vc-draw-shape', JSON.stringify(item));
    e.dataTransfer.effectAllowed = 'copy';
  };

  const handleAddSelectedToScratchpad = () => {
    const page = document.pages[document.activePageIndex];
    if (!page || selectedIds.length === 0) return;
    const el = page.elements[selectedIds[0]];
    if (!el) return;

    addToScratchpad({
      name: el.label || 'Custom Shape',
      shapeType: el.shapeType || 'rectangle',
      width: el.bounds.width,
      height: el.bounds.height,
      label: el.label,
      style: el.style,
    });
  };

  if (!leftSidebarOpen) return null;

  return (
    <div className="w-64 h-full bg-white dark:bg-slate-900 border-r border-slate-200 dark:border-slate-800 flex flex-col select-none shrink-0 z-20">
      {/* Top Tabs */}
      <div className="flex border-b border-slate-200 dark:border-slate-800 text-xs font-semibold">
        <button
          onClick={() => setActiveTab('shapes')}
          className={`flex-1 py-2.5 flex items-center justify-center gap-1.5 border-b-2 transition-colors ${
            activeTab === 'shapes'
              ? 'border-blue-600 text-blue-600 dark:text-blue-400 bg-blue-50/50 dark:bg-blue-950/20'
              : 'border-transparent text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'
          }`}
        >
          <Shapes className="w-3.5 h-3.5" />
          Shapes
        </button>
        <button
          onClick={() => setActiveTab('scratchpad')}
          className={`flex-1 py-2.5 flex items-center justify-center gap-1.5 border-b-2 transition-colors ${
            activeTab === 'scratchpad'
              ? 'border-blue-600 text-blue-600 dark:text-blue-400 bg-blue-50/50 dark:bg-blue-950/20'
              : 'border-transparent text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'
          }`}
        >
          <Bookmark className="w-3.5 h-3.5" />
          Scratchpad
        </button>
        <button
          onClick={() => setActiveTab('custom')}
          className={`flex-1 py-2.5 flex items-center justify-center gap-1.5 border-b-2 transition-colors ${
            activeTab === 'custom'
              ? 'border-blue-600 text-blue-600 dark:text-blue-400 bg-blue-50/50 dark:bg-blue-950/20'
              : 'border-transparent text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'
          }`}
        >
          <Boxes className="w-3.5 h-3.5" />
          Custom
        </button>
      </div>

      {/* SHAPES TAB */}
      {activeTab === 'shapes' && (
        <div className="flex-1 flex flex-col overflow-hidden">
          {/* Shape Search Bar */}
          <div className="p-2 border-b border-slate-200 dark:border-slate-800">
            <div className="relative">
              <Search className="w-4 h-4 absolute left-2.5 top-2.5 text-slate-400" />
              <input
                type="text"
                placeholder="Search shapes & icons..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-8 pr-7 py-1.5 bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-md text-xs text-slate-800 dark:text-slate-200 placeholder-slate-400 focus:outline-none focus:border-blue-500"
              />
              {searchQuery && (
                <button
                  onClick={() => setSearchQuery('')}
                  className="absolute right-2 top-2 text-slate-400 hover:text-slate-600"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>

          {/* Categories Accordion */}
          <div className="flex-1 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800/60 p-1">
            {filteredLibraries.map((lib) => {
              const isExpanded = expandedCategories[lib.id] ?? !!searchQuery;

              return (
                <div key={lib.id} className="py-1">
                  <button
                    onClick={() => toggleCategory(lib.id)}
                    className="w-full px-2 py-1.5 flex items-center justify-between text-xs font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800/50 rounded"
                  >
                    <span className="flex items-center gap-1.5">
                      {isExpanded ? (
                        <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
                      ) : (
                        <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
                      )}
                      {lib.name}
                    </span>
                    <span className="text-[10px] text-slate-400 bg-slate-100 dark:bg-slate-800 px-1.5 py-0.5 rounded-full font-mono">
                      {lib.items.length}
                    </span>
                  </button>

                  {isExpanded && (
                    <div className="grid grid-cols-2 gap-1.5 p-1.5">
                      {lib.items.map((item) => (
                        <div
                          key={item.id}
                          draggable
                          onDragStart={(e) => handleDragStart(e, item)}
                          className="flex flex-col items-center justify-center p-2 rounded border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/30 hover:bg-blue-50 dark:hover:bg-blue-950/30 hover:border-blue-300 dark:hover:border-blue-700 cursor-grab active:cursor-grabbing transition-all text-center group"
                          title={item.name}
                        >
                          <div className="w-9 h-7 flex items-center justify-center mb-1">
                            {/* Shape Vector Preview */}
                            <svg className="w-8 h-6 overflow-visible">
                              {item.shapeType === 'ellipse' || item.shapeType === 'circle' ? (
                                <ellipse cx="16" cy="12" rx="14" ry="10" fill="#eff6ff" stroke="#3b82f6" strokeWidth="1.5" />
                              ) : item.shapeType === 'diamond' ? (
                                <polygon points="16,2 30,12 16,22 2,12" fill="#eff6ff" stroke="#3b82f6" strokeWidth="1.5" />
                              ) : item.shapeType === 'triangle' ? (
                                <polygon points="16,3 29,21 3,21" fill="#eff6ff" stroke="#3b82f6" strokeWidth="1.5" />
                              ) : item.shapeType === 'cylinder' ? (
                                <g>
                                  <path d="M 4 7 L 4 19 A 12 3 0 0 0 28 19 L 28 7 Z" fill="#eff6ff" stroke="#3b82f6" strokeWidth="1.5" />
                                  <ellipse cx="16" cy="7" rx="12" ry="3" fill="#eff6ff" stroke="#3b82f6" strokeWidth="1.5" />
                                </g>
                              ) : item.shapeType === 'cloud' ? (
                                <path d="M 6 16 A 6 6 0 0 1 12 8 A 8 8 0 0 1 24 9 A 6 6 0 0 1 26 16 Z" fill="#eff6ff" stroke="#3b82f6" strokeWidth="1.5" />
                              ) : item.shapeType === 'actor' ? (
                                <g stroke="#3b82f6" strokeWidth="1.5" fill="none">
                                  <circle cx="16" cy="6" r="4" fill="#eff6ff" />
                                  <line x1="16" y1="10" x2="16" y2="18" />
                                  <line x1="10" y1="13" x2="22" y2="13" />
                                  <line x1="16" y1="18" x2="11" y2="23" />
                                  <line x1="16" y1="18" x2="21" y2="23" />
                                </g>
                              ) : (
                                <rect x="2" y="3" width="28" height="18" rx={item.shapeType === 'rounded' ? 4 : 0} fill="#eff6ff" stroke="#3b82f6" strokeWidth="1.5" />
                              )}
                            </svg>
                          </div>
                          <span className="text-[10px] text-slate-600 dark:text-slate-400 group-hover:text-blue-600 dark:group-hover:text-blue-400 truncate w-full px-1">
                            {item.name}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* SCRATCHPAD TAB */}
      {activeTab === 'scratchpad' && (
        <div className="flex-1 flex flex-col p-2 overflow-y-auto">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">
              Saved Elements ({scratchpadItems.length})
            </span>
            <button
              onClick={handleAddSelectedToScratchpad}
              disabled={selectedIds.length === 0}
              className="px-2 py-1 bg-blue-600 text-white rounded text-[11px] font-medium hover:bg-blue-700 disabled:opacity-40 flex items-center gap-1"
            >
              <Plus className="w-3 h-3" />
              Save Selected
            </button>
          </div>

          {scratchpadItems.length === 0 ? (
            <div className="flex-1 flex flex-col items-center justify-center text-center p-4 text-slate-400">
              <Bookmark className="w-8 h-8 mb-2 stroke-1" />
              <p className="text-xs">Your scratchpad is empty.</p>
              <p className="text-[10px] mt-1 text-slate-500">
                Select any shape on canvas and click &quot;Save Selected&quot; to keep it handy.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-2">
              {scratchpadItems.map((item) => (
                <div
                  key={item.id}
                  draggable
                  onDragStart={(e) =>
                    handleDragStart(e, {
                      id: item.id,
                      name: item.name,
                      category: 'Scratchpad',
                      shapeType: item.shapeType,
                      defaultWidth: item.width,
                      defaultHeight: item.height,
                      defaultLabel: item.label,
                      defaultStyle: item.style,
                      tags: ['scratchpad'],
                    })
                  }
                  className="relative p-2 border border-slate-200 dark:border-slate-800 rounded bg-slate-50 dark:bg-slate-800/50 hover:border-blue-400 flex flex-col items-center cursor-grab group"
                >
                  <button
                    onClick={() => removeFromScratchpad(item.id)}
                    className="absolute top-1 right-1 opacity-0 group-hover:opacity-100 p-0.5 text-red-500 hover:text-red-700"
                    title="Remove from scratchpad"
                  >
                    <Trash2 className="w-3 h-3" />
                  </button>
                  <div className="w-8 h-8 flex items-center justify-center my-1 bg-white dark:bg-slate-700 rounded border border-slate-200 dark:border-slate-600 text-xs font-bold text-blue-600">
                    {item.label ? item.label.slice(0, 3) : '■'}
                  </div>
                  <span className="text-[10px] text-slate-600 dark:text-slate-300 truncate w-full text-center">
                    {item.name}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* CUSTOM LIBRARIES TAB */}
      {activeTab === 'custom' && (
        <div className="flex-1 flex flex-col p-2 overflow-y-auto">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">
              Custom Libraries
            </span>
            <button
              onClick={() => setShowAddLib(true)}
              className="px-2 py-1 bg-blue-600 text-white rounded text-[11px] font-medium hover:bg-blue-700 flex items-center gap-1"
            >
              <Plus className="w-3 h-3" />
              New Library
            </button>
          </div>

          {showAddLib && (
            <div className="p-2 mb-2 bg-slate-100 dark:bg-slate-800 rounded border border-blue-400 flex flex-col gap-1.5">
              <input
                type="text"
                placeholder="Library Name..."
                value={newLibName}
                onChange={(e) => setNewLibName(e.target.value)}
                className="w-full px-2 py-1 text-xs border rounded bg-white dark:bg-slate-700 dark:border-slate-600 dark:text-white"
              />
              <div className="flex justify-end gap-1">
                <button
                  onClick={() => setShowAddLib(false)}
                  className="px-2 py-0.5 text-[10px] text-slate-600 dark:text-slate-300"
                >
                  Cancel
                </button>
                <button
                  onClick={() => {
                    if (newLibName.trim()) {
                      createCustomLibrary(newLibName.trim());
                      setNewLibName('');
                      setShowAddLib(false);
                    }
                  }}
                  className="px-2 py-0.5 text-[10px] bg-blue-600 text-white rounded"
                >
                  Create
                </button>
              </div>
            </div>
          )}

          {customLibraries.length === 0 ? (
            <div className="flex-1 flex flex-col items-center justify-center text-center p-4 text-slate-400">
              <FolderOpen className="w-8 h-8 mb-2 stroke-1" />
              <p className="text-xs">No custom libraries yet.</p>
              <p className="text-[10px] mt-1 text-slate-500">
                Create your own reusable domain-specific libraries and import custom SVG shapes.
              </p>
            </div>
          ) : (
            <div className="space-y-2">
              {customLibraries.map((lib) => (
                <div key={lib.id} className="p-2 border rounded border-slate-200 dark:border-slate-800">
                  <div className="font-semibold text-xs text-slate-800 dark:text-slate-200">{lib.name}</div>
                  <div className="text-[10px] text-slate-500">{lib.items.length} items</div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
