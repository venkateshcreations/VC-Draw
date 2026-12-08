import React from 'react';
import {
  Paintbrush,
  Type,
  LayoutGrid,
  Sliders,
  AlignLeft,
  AlignCenter,
  AlignRight,
  Bold,
  Italic,
  Lock,
  Unlock,
  Layers,
  ArrowUp,
  ArrowDown,
  Group,
  Ungroup,
} from 'lucide-react';
import { useUIStore, InspectorTab } from '../../state/uiStore';
import { useDiagramStore } from '../../state/diagramStore';

const COLOR_PALETTE = [
  '#ffffff', '#f8fafc', '#f1f5f9', '#e2e8f0', '#cbd5e1', '#94a3b8', '#64748b', '#334155', '#1e293b', '#0f172a',
  '#eff6ff', '#dbeafe', '#bfdbfe', '#93c5fd', '#60a5fa', '#3b82f6', '#2563eb', '#1d4ed8', '#1e40af', '#172554',
  '#f0fdf4', '#dcfce7', '#bbf7d0', '#86efac', '#4ade80', '#22c55e', '#16a34a', '#15803d', '#166534', '#14532d',
  '#fefce8', '#fef9c3', '#fef08a', '#fde047', '#facc15', '#eab308', '#ca8a04', '#a16207', '#854d0e', '#713f12',
  '#fff1f2', '#ffe4e6', '#fecdd3', '#fda4af', '#fb7185', '#f43f5e', '#e11d48', '#be123c', '#9f1239', '#881337',
  '#faf5ff', '#f3e8ff', '#e9d5ff', '#d8b4fe', '#c084fc', '#a855f7', '#9333ea', '#7e22ce', '#6b21a8', '#581c87',
];

export const RightSidebar: React.FC = () => {
  const activeTab = useUIStore((s) => s.activeInspectorTab);
  const setActiveTab = useUIStore((s) => s.setActiveInspectorTab);
  const rightSidebarOpen = useUIStore((s) => s.rightSidebarOpen);

  const document = useDiagramStore((s) => s.document);
  const selectedIds = useDiagramStore((s) => s.selectedIds);
  const updateSelectedStyle = useDiagramStore((s) => s.updateSelectedStyle);
  const updateElement = useDiagramStore((s) => s.updateElement);
  const bringToFront = useDiagramStore((s) => s.bringToFront);
  const sendToBack = useDiagramStore((s) => s.sendToBack);
  const bringForward = useDiagramStore((s) => s.bringForward);
  const sendBackward = useDiagramStore((s) => s.sendBackward);
  const alignElements = useDiagramStore((s) => s.alignElements);
  const distributeElements = useDiagramStore((s) => s.distributeElements);
  const groupSelected = useDiagramStore((s) => s.groupSelected);
  const ungroupSelected = useDiagramStore((s) => s.ungroupSelected);
  const lockElements = useDiagramStore((s) => s.lockElements);
  const updatePageSettings = useDiagramStore((s) => s.updatePageSettings);

  const activePage = document.pages[document.activePageIndex] || document.pages[0];
  const selectedElements = selectedIds.map((id) => activePage.elements[id]).filter(Boolean);
  const firstElement = selectedElements[0];

  if (!rightSidebarOpen) return null;

  return (
    <div className="w-72 h-full bg-white dark:bg-slate-900 border-l border-slate-200 dark:border-slate-800 flex flex-col select-none shrink-0 z-20">
      {/* Inspector Tabs */}
      <div className="flex border-b border-slate-200 dark:border-slate-800 text-xs font-semibold">
        <button
          onClick={() => setActiveTab('style')}
          className={`flex-1 py-2.5 flex items-center justify-center gap-1 border-b-2 transition-colors ${
            activeTab === 'style'
              ? 'border-blue-600 text-blue-600 dark:text-blue-400 bg-blue-50/50 dark:bg-blue-950/20'
              : 'border-transparent text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'
          }`}
          title="Style"
        >
          <Paintbrush className="w-3.5 h-3.5" />
          Style
        </button>
        <button
          onClick={() => setActiveTab('text')}
          className={`flex-1 py-2.5 flex items-center justify-center gap-1 border-b-2 transition-colors ${
            activeTab === 'text'
              ? 'border-blue-600 text-blue-600 dark:text-blue-400 bg-blue-50/50 dark:bg-blue-950/20'
              : 'border-transparent text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'
          }`}
          title="Typography"
        >
          <Type className="w-3.5 h-3.5" />
          Text
        </button>
        <button
          onClick={() => setActiveTab('arrange')}
          className={`flex-1 py-2.5 flex items-center justify-center gap-1 border-b-2 transition-colors ${
            activeTab === 'arrange'
              ? 'border-blue-600 text-blue-600 dark:text-blue-400 bg-blue-50/50 dark:bg-blue-950/20'
              : 'border-transparent text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'
          }`}
          title="Arrange"
        >
          <LayoutGrid className="w-3.5 h-3.5" />
          Arrange
        </button>
        <button
          onClick={() => setActiveTab('properties')}
          className={`flex-1 py-2.5 flex items-center justify-center gap-1 border-b-2 transition-colors ${
            activeTab === 'properties'
              ? 'border-blue-600 text-blue-600 dark:text-blue-400 bg-blue-50/50 dark:bg-blue-950/20'
              : 'border-transparent text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'
          }`}
          title="Geometry & Data"
        >
          <Sliders className="w-3.5 h-3.5" />
          Props
        </button>
      </div>

      {/* BODY */}
      <div className="flex-1 p-3 overflow-y-auto space-y-4 text-xs">
        {selectedElements.length === 0 ? (
          /* PAGE LEVEL SETTINGS */
          <div className="space-y-4 text-slate-700 dark:text-slate-300">
            <div className="font-semibold text-slate-900 dark:text-slate-100 pb-1 border-b border-slate-200 dark:border-slate-800">
              Page Settings
            </div>

            <div className="space-y-2">
              <label className="text-[11px] text-slate-500">Page Format</label>
              <select
                value={activePage.settings.pageFormat}
                onChange={(e) => updatePageSettings({ pageFormat: e.target.value as any })}
                className="w-full px-2 py-1.5 bg-slate-100 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded text-xs"
              >
                <option value="A4">A4 (210 x 297 mm)</option>
                <option value="A3">A3 (297 x 420 mm)</option>
                <option value="Letter">US Letter</option>
                <option value="Custom">Custom Size</option>
              </select>
            </div>

            <div className="space-y-2">
              <label className="text-[11px] text-slate-500">Orientation</label>
              <div className="flex gap-2">
                <button
                  onClick={() => updatePageSettings({ orientation: 'landscape' })}
                  className={`flex-1 py-1 px-2 border rounded font-medium ${
                    activePage.settings.orientation === 'landscape'
                      ? 'border-blue-500 bg-blue-50 dark:bg-blue-950/40 text-blue-600'
                      : 'border-slate-300 dark:border-slate-700'
                  }`}
                >
                  Landscape
                </button>
                <button
                  onClick={() => updatePageSettings({ orientation: 'portrait' })}
                  className={`flex-1 py-1 px-2 border rounded font-medium ${
                    activePage.settings.orientation === 'portrait'
                      ? 'border-blue-500 bg-blue-50 dark:bg-blue-950/40 text-blue-600'
                      : 'border-slate-300 dark:border-slate-700'
                  }`}
                >
                  Portrait
                </button>
              </div>
            </div>

            <div className="space-y-2">
              <label className="text-[11px] text-slate-500">Background Color</label>
              <div className="flex items-center gap-2">
                <input
                  type="color"
                  value={activePage.settings.backgroundColor || '#ffffff'}
                  onChange={(e) => updatePageSettings({ backgroundColor: e.target.value })}
                  className="w-7 h-7 rounded border border-slate-300 dark:border-slate-700 cursor-pointer p-0"
                />
                <span className="font-mono text-[11px]">{activePage.settings.backgroundColor || '#ffffff'}</span>
              </div>
            </div>

            <div className="pt-2 border-t border-slate-200 dark:border-slate-800 space-y-2">
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={activePage.settings.showGrid}
                  onChange={(e) => updatePageSettings({ showGrid: e.target.checked })}
                  className="rounded text-blue-600"
                />
                <span>Show Grid</span>
              </label>
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={activePage.settings.showRulers}
                  onChange={(e) => updatePageSettings({ showRulers: e.target.checked })}
                  className="rounded text-blue-600"
                />
                <span>Show Rulers</span>
              </label>
            </div>
          </div>
        ) : (
          /* ELEMENT SPECIFIC INSPECTOR */
          <>
            {/* STYLE TAB */}
            {activeTab === 'style' && (
              <div className="space-y-3.5 text-slate-700 dark:text-slate-300">
                {/* Fill Color */}
                <div>
                  <div className="flex justify-between items-center mb-1.5">
                    <span className="font-medium text-slate-800 dark:text-slate-200">Fill Color</span>
                    <input
                      type="color"
                      value={firstElement?.style?.fillColor || '#ffffff'}
                      onChange={(e) => updateSelectedStyle({ fillColor: e.target.value })}
                      className="w-6 h-6 rounded border p-0 cursor-pointer"
                    />
                  </div>
                  {/* Palette Swatches */}
                  <div className="grid grid-cols-10 gap-1 p-1 bg-slate-50 dark:bg-slate-800/40 rounded border border-slate-200 dark:border-slate-800">
                    {COLOR_PALETTE.slice(0, 20).map((color) => (
                      <button
                        key={color}
                        onClick={() => updateSelectedStyle({ fillColor: color })}
                        style={{ backgroundColor: color }}
                        className="w-4 h-4 rounded-sm border border-slate-300 dark:border-slate-700 hover:scale-125 transition-transform"
                      />
                    ))}
                  </div>
                </div>

                {/* Stroke Color & Width */}
                <div>
                  <div className="flex justify-between items-center mb-1.5">
                    <span className="font-medium text-slate-800 dark:text-slate-200">Stroke Color</span>
                    <input
                      type="color"
                      value={firstElement?.style?.strokeColor || '#3b82f6'}
                      onChange={(e) => updateSelectedStyle({ strokeColor: e.target.value })}
                      className="w-6 h-6 rounded border p-0 cursor-pointer"
                    />
                  </div>
                  <div className="flex items-center gap-2 mt-2">
                    <span className="text-[11px] text-slate-500 w-12">Width</span>
                    <input
                      type="range"
                      min="1"
                      max="10"
                      value={firstElement?.style?.strokeWidth ?? 2}
                      onChange={(e) => updateSelectedStyle({ strokeWidth: parseInt(e.target.value) })}
                      className="flex-1 accent-blue-600"
                    />
                    <span className="w-5 text-right font-mono text-[11px]">{firstElement?.style?.strokeWidth ?? 2}px</span>
                  </div>
                </div>

                {/* Rounded & Shadow Toggles */}
                <div className="grid grid-cols-2 gap-2 pt-2 border-t border-slate-200 dark:border-slate-800">
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={!!firstElement?.style?.rounded}
                      onChange={(e) => updateSelectedStyle({ rounded: e.target.checked })}
                      className="rounded text-blue-600"
                    />
                    <span>Rounded</span>
                  </label>
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={!!firstElement?.style?.shadow}
                      onChange={(e) => updateSelectedStyle({ shadow: e.target.checked })}
                      className="rounded text-blue-600"
                    />
                    <span>Shadow</span>
                  </label>
                </div>

                {/* Stroke Pattern */}
                <div>
                  <label className="text-[11px] text-slate-500 block mb-1">Pattern</label>
                  <div className="flex gap-2">
                    <button
                      onClick={() => updateSelectedStyle({ strokePattern: 'solid' })}
                      className={`flex-1 py-1 border rounded text-xs ${
                        firstElement?.style?.strokePattern !== 'dashed'
                          ? 'border-blue-500 bg-blue-50 dark:bg-blue-950/40 text-blue-600'
                          : 'border-slate-300 dark:border-slate-700'
                      }`}
                    >
                      Solid
                    </button>
                    <button
                      onClick={() => updateSelectedStyle({ strokePattern: 'dashed' })}
                      className={`flex-1 py-1 border rounded text-xs ${
                        firstElement?.style?.strokePattern === 'dashed'
                          ? 'border-blue-500 bg-blue-50 dark:bg-blue-950/40 text-blue-600'
                          : 'border-slate-300 dark:border-slate-700'
                      }`}
                    >
                      Dashed
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* TEXT TAB */}
            {activeTab === 'text' && (
              <div className="space-y-3.5 text-slate-700 dark:text-slate-300">
                {/* Font Family */}
                <div>
                  <label className="text-[11px] text-slate-500 block mb-1">Font Family</label>
                  <select
                    value={firstElement?.style?.fontFamily || 'Inter, sans-serif'}
                    onChange={(e) => updateSelectedStyle({ fontFamily: e.target.value })}
                    className="w-full px-2 py-1.5 bg-slate-100 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded text-xs"
                  >
                    <option value="Inter, system-ui, sans-serif">Inter (Modern Sans)</option>
                    <option value="Arial, sans-serif">Arial</option>
                    <option value="Roboto, sans-serif">Roboto</option>
                    <option value="'Segoe UI', sans-serif">Segoe UI</option>
                    <option value="'Courier New', monospace">Courier New (Monospace)</option>
                    <option value="Georgia, serif">Georgia (Serif)</option>
                  </select>
                </div>

                {/* Font Size & Color */}
                <div className="flex gap-2 items-center">
                  <div className="flex-1">
                    <label className="text-[11px] text-slate-500 block mb-1">Size</label>
                    <input
                      type="number"
                      min="8"
                      max="72"
                      value={firstElement?.style?.fontSize || 13}
                      onChange={(e) => updateSelectedStyle({ fontSize: parseInt(e.target.value) || 13 })}
                      className="w-full px-2 py-1 bg-slate-100 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded text-xs font-mono"
                    />
                  </div>
                  <div>
                    <label className="text-[11px] text-slate-500 block mb-1">Color</label>
                    <input
                      type="color"
                      value={firstElement?.style?.fontColor || '#1e293b'}
                      onChange={(e) => updateSelectedStyle({ fontColor: e.target.value })}
                      className="w-7 h-7 rounded border p-0 cursor-pointer"
                    />
                  </div>
                </div>

                {/* Formatting Toggles */}
                <div>
                  <label className="text-[11px] text-slate-500 block mb-1">Style & Alignment</label>
                  <div className="flex gap-1.5">
                    <button
                      onClick={() =>
                        updateSelectedStyle({
                          fontStyle: {
                            ...firstElement?.style?.fontStyle,
                            bold: !firstElement?.style?.fontStyle?.bold,
                          },
                        })
                      }
                      className={`p-1.5 border rounded ${
                        firstElement?.style?.fontStyle?.bold
                          ? 'bg-blue-100 dark:bg-blue-900 border-blue-500 text-blue-600'
                          : 'border-slate-300 dark:border-slate-700'
                      }`}
                    >
                      <Bold className="w-3.5 h-3.5" />
                    </button>
                    <button
                      onClick={() =>
                        updateSelectedStyle({
                          fontStyle: {
                            ...firstElement?.style?.fontStyle,
                            italic: !firstElement?.style?.fontStyle?.italic,
                          },
                        })
                      }
                      className={`p-1.5 border rounded ${
                        firstElement?.style?.fontStyle?.italic
                          ? 'bg-blue-100 dark:bg-blue-900 border-blue-500 text-blue-600'
                          : 'border-slate-300 dark:border-slate-700'
                      }`}
                    >
                      <Italic className="w-3.5 h-3.5" />
                    </button>
                    <div className="w-[1px] bg-slate-200 dark:bg-slate-700 mx-1" />
                    <button
                      onClick={() => updateSelectedStyle({ align: 'left' })}
                      className={`p-1.5 border rounded ${
                        firstElement?.style?.align === 'left'
                          ? 'bg-blue-100 dark:bg-blue-900 border-blue-500 text-blue-600'
                          : 'border-slate-300 dark:border-slate-700'
                      }`}
                    >
                      <AlignLeft className="w-3.5 h-3.5" />
                    </button>
                    <button
                      onClick={() => updateSelectedStyle({ align: 'center' })}
                      className={`p-1.5 border rounded ${
                        firstElement?.style?.align === 'center' || !firstElement?.style?.align
                          ? 'bg-blue-100 dark:bg-blue-900 border-blue-500 text-blue-600'
                          : 'border-slate-300 dark:border-slate-700'
                      }`}
                    >
                      <AlignCenter className="w-3.5 h-3.5" />
                    </button>
                    <button
                      onClick={() => updateSelectedStyle({ align: 'right' })}
                      className={`p-1.5 border rounded ${
                        firstElement?.style?.align === 'right'
                          ? 'bg-blue-100 dark:bg-blue-900 border-blue-500 text-blue-600'
                          : 'border-slate-300 dark:border-slate-700'
                      }`}
                    >
                      <AlignRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* ARRANGE TAB */}
            {activeTab === 'arrange' && (
              <div className="space-y-3.5 text-slate-700 dark:text-slate-300">
                {/* Z-Order Buttons */}
                <div>
                  <span className="font-medium text-slate-800 dark:text-slate-200 block mb-1.5">Layer Order</span>
                  <div className="grid grid-cols-2 gap-1.5">
                    <button
                      onClick={() => bringToFront(selectedIds)}
                      className="px-2 py-1.5 border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 rounded flex items-center justify-center gap-1.5"
                    >
                      <ArrowUp className="w-3.5 h-3.5 text-blue-600" />
                      Bring to Front
                    </button>
                    <button
                      onClick={() => sendToBack(selectedIds)}
                      className="px-2 py-1.5 border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 rounded flex items-center justify-center gap-1.5"
                    >
                      <ArrowDown className="w-3.5 h-3.5 text-blue-600" />
                      Send to Back
                    </button>
                    <button
                      onClick={() => bringForward(selectedIds)}
                      className="px-2 py-1 border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 rounded text-[11px]"
                    >
                      Bring Forward
                    </button>
                    <button
                      onClick={() => sendBackward(selectedIds)}
                      className="px-2 py-1 border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 rounded text-[11px]"
                    >
                      Send Backward
                    </button>
                  </div>
                </div>

                {/* Alignment */}
                {selectedIds.length > 1 && (
                  <div>
                    <span className="font-medium text-slate-800 dark:text-slate-200 block mb-1.5">Align Elements</span>
                    <div className="grid grid-cols-3 gap-1">
                      <button onClick={() => alignElements('left')} className="p-1 border rounded hover:bg-slate-100 dark:hover:bg-slate-800 text-center">Left</button>
                      <button onClick={() => alignElements('center')} className="p-1 border rounded hover:bg-slate-100 dark:hover:bg-slate-800 text-center">Center</button>
                      <button onClick={() => alignElements('right')} className="p-1 border rounded hover:bg-slate-100 dark:hover:bg-slate-800 text-center">Right</button>
                      <button onClick={() => alignElements('top')} className="p-1 border rounded hover:bg-slate-100 dark:hover:bg-slate-800 text-center">Top</button>
                      <button onClick={() => alignElements('middle')} className="p-1 border rounded hover:bg-slate-100 dark:hover:bg-slate-800 text-center">Middle</button>
                      <button onClick={() => alignElements('bottom')} className="p-1 border rounded hover:bg-slate-100 dark:hover:bg-slate-800 text-center">Bottom</button>
                    </div>

                    <span className="font-medium text-slate-800 dark:text-slate-200 block mt-2 mb-1.5">Distribute</span>
                    <div className="grid grid-cols-2 gap-1.5">
                      <button onClick={() => distributeElements('horizontal')} className="p-1 border rounded hover:bg-slate-100 dark:hover:bg-slate-800 text-center">Horizontal</button>
                      <button onClick={() => distributeElements('vertical')} className="p-1 border rounded hover:bg-slate-100 dark:hover:bg-slate-800 text-center">Vertical</button>
                    </div>
                  </div>
                )}

                {/* Grouping / Lock */}
                <div className="pt-2 border-t border-slate-200 dark:border-slate-800 grid grid-cols-2 gap-1.5">
                  <button
                    onClick={groupSelected}
                    disabled={selectedIds.length < 2}
                    className="p-1.5 border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 rounded flex items-center justify-center gap-1 disabled:opacity-40"
                  >
                    <Group className="w-3.5 h-3.5" />
                    Group
                  </button>
                  <button
                    onClick={ungroupSelected}
                    className="p-1.5 border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 rounded flex items-center justify-center gap-1"
                  >
                    <Ungroup className="w-3.5 h-3.5" />
                    Ungroup
                  </button>
                  <button
                    onClick={() => lockElements(selectedIds, true)}
                    className="p-1.5 border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 rounded flex items-center justify-center gap-1"
                  >
                    <Lock className="w-3.5 h-3.5" />
                    Lock
                  </button>
                  <button
                    onClick={() => lockElements(selectedIds, false)}
                    className="p-1.5 border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 rounded flex items-center justify-center gap-1"
                  >
                    <Unlock className="w-3.5 h-3.5" />
                    Unlock
                  </button>
                </div>
              </div>
            )}

            {/* PROPERTIES & GEOMETRY TAB */}
            {activeTab === 'properties' && firstElement && (
              <div className="space-y-3.5 text-slate-700 dark:text-slate-300">
                <div>
                  <span className="font-medium text-slate-800 dark:text-slate-200 block mb-1.5">Geometry</span>
                  <div className="grid grid-cols-2 gap-2 font-mono">
                    <div>
                      <span className="text-[10px] text-slate-500">X Position</span>
                      <input
                        type="number"
                        value={Math.round(firstElement.bounds.x)}
                        onChange={(e) =>
                          updateElement(firstElement.id, {
                            bounds: { ...firstElement.bounds, x: parseInt(e.target.value) || 0 },
                          })
                        }
                        className="w-full px-2 py-1 bg-slate-100 dark:bg-slate-800 border rounded text-xs"
                      />
                    </div>
                    <div>
                      <span className="text-[10px] text-slate-500">Y Position</span>
                      <input
                        type="number"
                        value={Math.round(firstElement.bounds.y)}
                        onChange={(e) =>
                          updateElement(firstElement.id, {
                            bounds: { ...firstElement.bounds, y: parseInt(e.target.value) || 0 },
                          })
                        }
                        className="w-full px-2 py-1 bg-slate-100 dark:bg-slate-800 border rounded text-xs"
                      />
                    </div>
                    <div>
                      <span className="text-[10px] text-slate-500">Width</span>
                      <input
                        type="number"
                        value={Math.round(firstElement.bounds.width)}
                        onChange={(e) =>
                          updateElement(firstElement.id, {
                            bounds: { ...firstElement.bounds, width: Math.max(10, parseInt(e.target.value) || 10) },
                          })
                        }
                        className="w-full px-2 py-1 bg-slate-100 dark:bg-slate-800 border rounded text-xs"
                      />
                    </div>
                    <div>
                      <span className="text-[10px] text-slate-500">Height</span>
                      <input
                        type="number"
                        value={Math.round(firstElement.bounds.height)}
                        onChange={(e) =>
                          updateElement(firstElement.id, {
                            bounds: { ...firstElement.bounds, height: Math.max(10, parseInt(e.target.value) || 10) },
                          })
                        }
                        className="w-full px-2 py-1 bg-slate-100 dark:bg-slate-800 border rounded text-xs"
                      />
                    </div>
                  </div>
                </div>

                <div className="pt-2 border-t border-slate-200 dark:border-slate-800 space-y-2">
                  <div>
                    <label className="text-[10px] text-slate-500 block mb-1">Tooltip / Hover Info</label>
                    <input
                      type="text"
                      placeholder="Add tooltip..."
                      value={firstElement.tooltip || ''}
                      onChange={(e) => updateElement(firstElement.id, { tooltip: e.target.value })}
                      className="w-full px-2 py-1 bg-slate-100 dark:bg-slate-800 border rounded text-xs"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] text-slate-500 block mb-1">Hyperlink URL</label>
                    <input
                      type="text"
                      placeholder="https://..."
                      value={firstElement.hyperlink || ''}
                      onChange={(e) => updateElement(firstElement.id, { hyperlink: e.target.value })}
                      className="w-full px-2 py-1 bg-slate-100 dark:bg-slate-800 border rounded text-xs font-mono"
                    />
                  </div>
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
};
