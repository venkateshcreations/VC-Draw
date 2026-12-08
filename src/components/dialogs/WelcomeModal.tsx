import React from 'react';
import {
  FilePlus,
  FolderOpen,
  Compass,
  Sparkles,
  ShieldCheck,
  X,
  ExternalLink,
} from 'lucide-react';
import { useUIStore } from '../../state/uiStore';
import { useDiagramStore } from '../../state/diagramStore';
import { TEMPLATES } from '../../templates/templateList';

export const WelcomeModal: React.FC = () => {
  const welcomeOpen = useUIStore((s) => s.welcomeOpen);
  const setWelcomeOpen = useUIStore((s) => s.setWelcomeOpen);
  const setTemplatesOpen = useUIStore((s) => s.setTemplatesOpen);
  const setImportOpen = useUIStore((s) => s.setImportOpen);
  const newDocument = useDiagramStore((s) => s.newDocument);
  const setDocument = useDiagramStore((s) => s.setDocument);

  if (!welcomeOpen) return null;

  const handleNewBlank = () => {
    newDocument();
    setWelcomeOpen(false);
  };

  const handleOpenSample = () => {
    const sample = TEMPLATES[1].createDocument(); // Cloud microservices architecture
    setDocument(sample);
    setWelcomeOpen(false);
  };

  return (
    <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-2xl w-full max-w-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-150">
        {/* Header */}
        <div className="p-6 bg-gradient-to-br from-blue-600 to-indigo-700 text-white relative">
          <button
            onClick={() => setWelcomeOpen(false)}
            className="absolute top-4 right-4 p-1 rounded-full text-white/70 hover:text-white hover:bg-white/10 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
          <div className="flex items-center gap-3 mb-2">
            <img src="./logo.svg" alt="VC-Draw Logo" className="w-11 h-11 rounded-xl shadow-md border border-white/25" />
            <div>
              <h1 className="text-2xl font-bold tracking-tight">VC-Draw</h1>
              <p className="text-xs text-blue-100 font-medium">Create. Connect. Visualize.</p>
            </div>
          </div>
          <p className="text-sm text-blue-50/90 max-w-lg mt-2">
            Professional offline diagramming and visual collaboration for architects, engineers, and creators.
          </p>
        </div>

        {/* Quick Start Grid */}
        <div className="p-6 grid grid-cols-2 gap-3 bg-slate-50 dark:bg-slate-900/50">
          <button
            onClick={handleNewBlank}
            className="p-4 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700/80 rounded-xl hover:border-blue-500 hover:shadow-md transition-all text-left flex items-start gap-3 group"
          >
            <div className="p-2.5 rounded-lg bg-blue-50 dark:bg-blue-950/50 text-blue-600 group-hover:scale-110 transition-transform">
              <FilePlus className="w-5 h-5" />
            </div>
            <div>
              <div className="font-semibold text-sm text-slate-800 dark:text-slate-100">
                New Blank Diagram
              </div>
              <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Start from a clean canvas with infinite workspace.
              </div>
            </div>
          </button>

          <button
            onClick={() => {
              setWelcomeOpen(false);
              setTemplatesOpen(true);
            }}
            className="p-4 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700/80 rounded-xl hover:border-blue-500 hover:shadow-md transition-all text-left flex items-start gap-3 group"
          >
            <div className="p-2.5 rounded-lg bg-purple-50 dark:bg-purple-950/50 text-purple-600 group-hover:scale-110 transition-transform">
              <Compass className="w-5 h-5" />
            </div>
            <div>
              <div className="font-semibold text-sm text-slate-800 dark:text-slate-100">
                Browse Templates
              </div>
              <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Flowcharts, Cloud Architecture, Mind Maps, ERD.
              </div>
            </div>
          </button>

          <button
            onClick={() => {
              setWelcomeOpen(false);
              setImportOpen(true);
            }}
            className="p-4 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700/80 rounded-xl hover:border-blue-500 hover:shadow-md transition-all text-left flex items-start gap-3 group"
          >
            <div className="p-2.5 rounded-lg bg-emerald-50 dark:bg-emerald-950/50 text-emerald-600 group-hover:scale-110 transition-transform">
              <FolderOpen className="w-5 h-5" />
            </div>
            <div>
              <div className="font-semibold text-sm text-slate-800 dark:text-slate-100">
                Open Existing File
              </div>
              <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Load .vcdraw, draw.io XML, or Mermaid diagrams.
              </div>
            </div>
          </button>

          <button
            onClick={handleOpenSample}
            className="p-4 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700/80 rounded-xl hover:border-blue-500 hover:shadow-md transition-all text-left flex items-start gap-3 group"
          >
            <div className="p-2.5 rounded-lg bg-amber-50 dark:bg-amber-950/50 text-amber-600 group-hover:scale-110 transition-transform">
              <Sparkles className="w-5 h-5" />
            </div>
            <div>
              <div className="font-semibold text-sm text-slate-800 dark:text-slate-100">
                Open Sample Architecture
              </div>
              <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Explore an editable microservices cloud diagram.
              </div>
            </div>
          </button>
        </div>

        {/* Footer with credits and offline badge */}
        <div className="px-6 py-4 bg-white dark:bg-slate-900 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between text-xs text-slate-500">
          <div className="flex items-center gap-1.5 text-emerald-600 dark:text-emerald-400 font-medium">
            <ShieldCheck className="w-4 h-4" />
            <span>100% Offline • No Telemetry • Zero Cloud Dependency</span>
          </div>

          <div className="text-right">
            <span>Designed by </span>
            <a
              href="https://venkateshcreations.github.io/portfolio/"
              target="_blank"
              rel="noreferrer"
              className="text-blue-600 hover:underline font-semibold"
            >
              Venkatesh Ammireddy
            </a>
          </div>
        </div>
      </div>
    </div>
  );
};
