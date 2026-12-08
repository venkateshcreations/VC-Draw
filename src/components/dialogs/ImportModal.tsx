import React, { useState } from 'react';
import { X, Upload, FileCode, AlertCircle, FileText, Check } from 'lucide-react';
import { useUIStore } from '../../state/uiStore';
import { useDiagramStore } from '../../state/diagramStore';
import { DrawioConverter } from '../../import-export/drawioConverter';
import { MermaidParser, CsvParser } from '../../import-export/mermaidParser';

export const ImportModal: React.FC = () => {
  const importOpen = useUIStore((s) => s.importOpen);
  const setImportOpen = useUIStore((s) => s.setImportOpen);
  const setDocument = useDiagramStore((s) => s.setDocument);

  const [activeTab, setActiveTab] = useState<'drawio' | 'mermaid' | 'csv' | 'vcdraw'>('drawio');
  const [inputText, setInputText] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  if (!importOpen) return null;

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (evt) => {
      const content = evt.target?.result as string;
      setInputText(content);
      if (file.name.endsWith('.drawio') || file.name.endsWith('.xml')) {
        setActiveTab('drawio');
      } else if (file.name.endsWith('.csv')) {
        setActiveTab('csv');
      } else if (file.name.endsWith('.vcdraw') || file.name.endsWith('.json')) {
        setActiveTab('vcdraw');
      }
    };
    reader.readAsText(file);
  };

  const handleImport = () => {
    setErrorMsg(null);
    if (!inputText.trim()) {
      setErrorMsg('Please paste diagram content or select a file to import.');
      return;
    }

    try {
      if (activeTab === 'drawio') {
        const doc = DrawioConverter.fromXml(inputText);
        setDocument(doc);
        setImportOpen(false);
      } else if (activeTab === 'mermaid') {
        const doc = MermaidParser.parse(inputText);
        setDocument(doc);
        setImportOpen(false);
      } else if (activeTab === 'csv') {
        const doc = CsvParser.parse(inputText);
        setDocument(doc);
        setImportOpen(false);
      } else if (activeTab === 'vcdraw') {
        const parsed = JSON.parse(inputText);
        if (!parsed.pages || !Array.isArray(parsed.pages)) {
          throw new Error('Invalid VC-Draw JSON format: missing pages array.');
        }
        setDocument(parsed);
        setImportOpen(false);
      }
    } catch (err: any) {
      setErrorMsg(err.message || 'Import failed. Please verify syntax.');
    }
  };

  return (
    <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-2xl w-full max-w-xl overflow-hidden animate-in fade-in zoom-in-95 duration-150">
        {/* Header */}
        <div className="p-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Upload className="w-5 h-5 text-blue-600" />
            <h2 className="font-bold text-base text-slate-800 dark:text-slate-100">
              Import Diagram
            </h2>
          </div>
          <button
            onClick={() => setImportOpen(false)}
            className="p-1 rounded-full text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Format Selector Tabs */}
        <div className="flex border-b border-slate-200 dark:border-slate-800 text-xs font-semibold bg-slate-50 dark:bg-slate-800/40">
          {[
            { id: 'drawio', label: 'draw.io XML (.drawio)' },
            { id: 'vcdraw', label: '.vcdraw / JSON' },
            { id: 'mermaid', label: 'Mermaid Syntax' },
            { id: 'csv', label: 'CSV Graph Data' },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => {
                setActiveTab(tab.id as any);
                setErrorMsg(null);
              }}
              className={`flex-1 py-2.5 text-center border-b-2 transition-colors ${
                activeTab === tab.id
                  ? 'border-blue-600 text-blue-600 dark:text-blue-400 bg-white dark:bg-slate-800'
                  : 'border-transparent text-slate-500 hover:text-slate-800 dark:hover:text-slate-300'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Body */}
        <div className="p-4 space-y-3">
          {/* File Picker Drag & Drop */}
          <div className="border border-dashed border-slate-300 dark:border-slate-700 rounded-xl p-4 text-center hover:border-blue-500 transition-colors bg-slate-50/50 dark:bg-slate-800/30 relative">
            <input
              type="file"
              onChange={handleFileUpload}
              className="absolute inset-0 opacity-0 cursor-pointer w-full h-full"
            />
            <Upload className="w-6 h-6 text-slate-400 mx-auto mb-1" />
            <p className="text-xs font-medium text-slate-700 dark:text-slate-300">
              Click to browse or drag file here
            </p>
            <p className="text-[10px] text-slate-500 mt-0.5">
              Supports .drawio, .xml, .vcdraw, .json, .csv
            </p>
          </div>

          {/* Paste Input Area */}
          <div>
            <label className="text-xs font-medium text-slate-700 dark:text-slate-300 block mb-1">
              Or paste text / code directly:
            </label>
            <textarea
              rows={8}
              value={inputText}
              onChange={(e) => setInputText(e.target.value)}
              placeholder={
                activeTab === 'drawio'
                  ? '<mxfile><diagram>...</diagram></mxfile>'
                  : activeTab === 'mermaid'
                  ? 'graph TD\n  A[Start] --> B{Approved?}\n  B -->|Yes| C[Ship Order]\n  B -->|No| D[Notify]'
                  : activeTab === 'csv'
                  ? 'Id,Label,Shape,Source,Target\n1,Start,rounded,,\n2,Process,rectangle,,\n3,,connector,1,2'
                  : '{\n  "version": "1.0.0",\n  "pages": [...]\n}'
              }
              className="w-full p-2.5 bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-xs font-mono outline-none focus:border-blue-500 text-slate-800 dark:text-slate-200"
            />
          </div>

          {/* Error Message */}
          {errorMsg && (
            <div className="p-2.5 rounded-lg bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800 flex items-start gap-2 text-red-600 dark:text-red-400 text-xs">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{errorMsg}</span>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="p-4 bg-slate-50 dark:bg-slate-800/60 border-t border-slate-200 dark:border-slate-800 flex justify-end gap-2">
          <button
            onClick={() => setImportOpen(false)}
            className="px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-medium hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            Cancel
          </button>
          <button
            onClick={handleImport}
            className="px-5 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs font-semibold shadow-md flex items-center gap-1.5"
          >
            <Check className="w-4 h-4" />
            Import Diagram
          </button>
        </div>
      </div>
    </div>
  );
};

export const ShortcutsModal: React.FC = () => {
  const shortcutsOpen = useUIStore((s) => s.shortcutsOpen);
  const setShortcutsOpen = useUIStore((s) => s.setShortcutsOpen);

  if (!shortcutsOpen) return null;

  const shortcutsList = [
    { cat: 'File & Document', list: [
      { key: 'Ctrl + N', desc: 'New Diagram' },
      { key: 'Ctrl + O', desc: 'Open / Import Diagram' },
      { key: 'Ctrl + S', desc: 'Save to Native File (.vcdraw)' },
      { key: 'Ctrl + Shift + S', desc: 'Save As...' },
      { key: 'Ctrl + P', desc: 'Print / Export to PDF' },
    ]},
    { cat: 'Edit & History', list: [
      { key: 'Ctrl + Z', desc: 'Undo' },
      { key: 'Ctrl + Y', desc: 'Redo' },
      { key: 'Ctrl + C', desc: 'Copy selected objects' },
      { key: 'Ctrl + X', desc: 'Cut selected objects' },
      { key: 'Ctrl + V', desc: 'Paste from clipboard' },
      { key: 'Ctrl + D', desc: 'Duplicate selected' },
      { key: 'Delete / Backspace', desc: 'Delete selected' },
      { key: 'Ctrl + A', desc: 'Select All on page' },
    ]},
    { cat: 'Arranging & Grouping', list: [
      { key: 'Ctrl + G', desc: 'Group selected shapes' },
      { key: 'Ctrl + Shift + G', desc: 'Ungroup selected' },
      { key: 'Ctrl + ]', desc: 'Bring to Front' },
      { key: 'Ctrl + [', desc: 'Send to Back' },
    ]},
    { cat: 'Navigation & Zoom', list: [
      { key: 'Ctrl + Mouse Wheel', desc: 'Smooth Zoom towards cursor' },
      { key: 'Ctrl + Plus (+)', desc: 'Zoom In' },
      { key: 'Ctrl + Minus (-)', desc: 'Zoom Out' },
      { key: 'Ctrl + 0', desc: 'Zoom to 100% (Actual)' },
      { key: 'Space + Drag', desc: 'Pan canvas freely' },
      { key: 'Escape', desc: 'Deselect / Cancel tool' },
    ]},
  ];

  return (
    <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-2xl w-full max-w-2xl max-h-[85vh] flex flex-col overflow-hidden animate-in fade-in zoom-in-95 duration-150">
        <div className="p-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
          <h2 className="font-bold text-base text-slate-800 dark:text-slate-100">
            Keyboard Shortcuts Reference
          </h2>
          <button
            onClick={() => setShortcutsOpen(false)}
            className="p-1 rounded-full text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 overflow-y-auto space-y-6">
          {shortcutsList.map((sec) => (
            <div key={sec.cat}>
              <h3 className="text-xs font-bold text-blue-600 dark:text-blue-400 uppercase tracking-wider mb-2">
                {sec.cat}
              </h3>
              <div className="border border-slate-200 dark:border-slate-800 rounded-lg divide-y divide-slate-100 dark:divide-slate-800 text-xs">
                {sec.list.map((item) => (
                  <div key={item.key} className="p-2.5 flex items-center justify-between">
                    <span className="text-slate-700 dark:text-slate-300">{item.desc}</span>
                    <kbd className="px-2 py-1 rounded bg-slate-100 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 font-mono text-[11px] font-semibold text-slate-800 dark:text-slate-200 shadow-sm">
                      {item.key}
                    </kbd>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
