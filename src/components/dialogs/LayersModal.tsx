import React, { useState } from 'react';
import { X, Layers, Plus, Eye, EyeOff, Lock, Unlock, Trash2 } from 'lucide-react';
import { useUIStore } from '../../state/uiStore';
import { useDiagramStore } from '../../state/diagramStore';

export const LayersModal: React.FC = () => {
  const layersOpen = useUIStore((s) => s.layersOpen);
  const setLayersOpen = useUIStore((s) => s.setLayersOpen);

  const document = useDiagramStore((s) => s.document);
  const addLayer = useDiagramStore((s) => s.addLayer);
  const deleteLayer = useDiagramStore((s) => s.deleteLayer);
  const setActiveLayer = useDiagramStore((s) => s.setActiveLayer);
  const toggleLayerVisibility = useDiagramStore((s) => s.toggleLayerVisibility);
  const toggleLayerLock = useDiagramStore((s) => s.toggleLayerLock);
  const renameLayer = useDiagramStore((s) => s.renameLayer);

  const [newLayerName, setNewLayerName] = useState('');
  const activePage = document.pages[document.activePageIndex] || document.pages[0];

  if (!layersOpen) return null;

  return (
    <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-2xl w-full max-w-md overflow-hidden animate-in fade-in zoom-in-95 duration-150">
        <div className="p-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Layers className="w-5 h-5 text-blue-600" />
            <h2 className="font-bold text-base text-slate-800 dark:text-slate-100">
              Manage Diagram Layers
            </h2>
          </div>
          <button
            onClick={() => setLayersOpen(false)}
            className="p-1 rounded-full text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-4 space-y-4 text-xs">
          {/* Add Layer Input */}
          <div className="flex gap-2">
            <input
              type="text"
              placeholder="New Layer Name..."
              value={newLayerName}
              onChange={(e) => setNewLayerName(e.target.value)}
              className="flex-1 px-3 py-1.5 bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-xs outline-none focus:border-blue-500"
            />
            <button
              onClick={() => {
                if (newLayerName.trim()) {
                  addLayer(newLayerName.trim());
                  setNewLayerName('');
                }
              }}
              className="px-3 py-1.5 bg-blue-600 text-white rounded-lg font-medium hover:bg-blue-700 flex items-center gap-1"
            >
              <Plus className="w-4 h-4" />
              Add
            </button>
          </div>

          {/* Layer List */}
          <div className="border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden divide-y divide-slate-100 dark:divide-slate-800">
            {activePage.layers.map((layer) => {
              const isActive = layer.id === activePage.activeLayerId;
              const elementCount = Object.values(activePage.elements).filter((el) => el.layerId === layer.id).length;

              return (
                <div
                  key={layer.id}
                  onClick={() => setActiveLayer(layer.id)}
                  className={`p-2.5 flex items-center justify-between cursor-pointer transition-colors ${
                    isActive
                      ? 'bg-blue-50/70 dark:bg-blue-950/30 text-blue-600 dark:text-blue-400 font-semibold'
                      : 'hover:bg-slate-50 dark:hover:bg-slate-800/50 text-slate-700 dark:text-slate-300'
                  }`}
                >
                  <div className="flex items-center gap-2">
                    <div className={`w-2.5 h-2.5 rounded-full ${isActive ? 'bg-blue-600' : 'bg-slate-300 dark:bg-slate-700'}`} />
                    <span>{layer.name}</span>
                    <span className="text-[10px] text-slate-400 font-mono">({elementCount} items)</span>
                  </div>

                  <div className="flex items-center gap-2" onClick={(e) => e.stopPropagation()}>
                    <button
                      onClick={() => toggleLayerVisibility(layer.id)}
                      className="p-1 hover:text-blue-600"
                      title={layer.visible ? 'Hide Layer' : 'Show Layer'}
                    >
                      {layer.visible ? <Eye className="w-4 h-4" /> : <EyeOff className="w-4 h-4 text-slate-400" />}
                    </button>
                    <button
                      onClick={() => toggleLayerLock(layer.id)}
                      className="p-1 hover:text-blue-600"
                      title={layer.locked ? 'Unlock Layer' : 'Lock Layer'}
                    >
                      {layer.locked ? <Lock className="w-4 h-4 text-amber-500" /> : <Unlock className="w-4 h-4 text-slate-400" />}
                    </button>
                    {activePage.layers.length > 1 && (
                      <button
                        onClick={() => deleteLayer(layer.id)}
                        className="p-1 text-slate-400 hover:text-red-500"
                        title="Delete Layer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};

export const PageSetupModal: React.FC = () => {
  const pageSetupOpen = useUIStore((s) => s.pageSetupOpen);
  const setPageSetupOpen = useUIStore((s) => s.setPageSetupOpen);

  const document = useDiagramStore((s) => s.document);
  const updatePageSettings = useDiagramStore((s) => s.updatePageSettings);

  const activePage = document.pages[document.activePageIndex] || document.pages[0];

  if (!pageSetupOpen) return null;

  return (
    <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-2xl w-full max-w-md overflow-hidden animate-in fade-in zoom-in-95 duration-150">
        <div className="p-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
          <h2 className="font-bold text-base text-slate-800 dark:text-slate-100">
            Page Setup
          </h2>
          <button
            onClick={() => setPageSetupOpen(false)}
            className="p-1 rounded-full text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 space-y-4 text-xs text-slate-700 dark:text-slate-300">
          <div>
            <label className="text-slate-500 block mb-1">Page Format</label>
            <select
              value={activePage.settings.pageFormat}
              onChange={(e) => updatePageSettings({ pageFormat: e.target.value as any })}
              className="w-full px-3 py-1.5 bg-slate-100 dark:bg-slate-800 border rounded-lg"
            >
              <option value="A4">A4 (210 x 297 mm)</option>
              <option value="A3">A3 (297 x 420 mm)</option>
              <option value="Letter">US Letter</option>
              <option value="Custom">Custom Size</option>
            </select>
          </div>

          <div>
            <label className="text-slate-500 block mb-1">Orientation</label>
            <div className="flex gap-2">
              <button
                onClick={() => updatePageSettings({ orientation: 'landscape' })}
                className={`flex-1 py-1.5 border rounded-lg font-medium ${
                  activePage.settings.orientation === 'landscape'
                    ? 'border-blue-600 bg-blue-50 dark:bg-blue-950/40 text-blue-600'
                    : 'border-slate-200 dark:border-slate-700'
                }`}
              >
                Landscape
              </button>
              <button
                onClick={() => updatePageSettings({ orientation: 'portrait' })}
                className={`flex-1 py-1.5 border rounded-lg font-medium ${
                  activePage.settings.orientation === 'portrait'
                    ? 'border-blue-600 bg-blue-50 dark:bg-blue-950/40 text-blue-600'
                    : 'border-slate-200 dark:border-slate-700'
                }`}
              >
                Portrait
              </button>
            </div>
          </div>

          <div>
            <label className="text-slate-500 block mb-1">Canvas Background</label>
            <div className="flex items-center gap-2">
              <input
                type="color"
                value={activePage.settings.backgroundColor || '#ffffff'}
                onChange={(e) => updatePageSettings({ backgroundColor: e.target.value })}
                className="w-8 h-8 rounded border p-0 cursor-pointer"
              />
              <span className="font-mono text-xs">{activePage.settings.backgroundColor || '#ffffff'}</span>
            </div>
          </div>
        </div>

        <div className="p-4 bg-slate-50 dark:bg-slate-800/60 border-t border-slate-200 dark:border-slate-800 flex justify-end">
          <button
            onClick={() => setPageSetupOpen(false)}
            className="px-5 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs font-semibold"
          >
            Apply & Close
          </button>
        </div>
      </div>
    </div>
  );
};
