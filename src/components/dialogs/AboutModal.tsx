import React from 'react';
import { X, ExternalLink, ShieldCheck, Heart } from 'lucide-react';
import { useUIStore } from '../../state/uiStore';

export const AboutModal: React.FC = () => {
  const aboutOpen = useUIStore((s) => s.aboutOpen);
  const setAboutOpen = useUIStore((s) => s.setAboutOpen);

  if (!aboutOpen) return null;

  return (
    <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-2xl w-full max-w-md overflow-hidden animate-in fade-in zoom-in-95 duration-150">
        {/* Banner */}
        <div className="p-6 bg-gradient-to-br from-blue-600 to-indigo-700 text-white text-center relative">
          <button
            onClick={() => setAboutOpen(false)}
            className="absolute top-4 right-4 p-1 rounded-full text-white/70 hover:text-white hover:bg-white/10"
          >
            <X className="w-5 h-5" />
          </button>
          <img src="./logo.svg" alt="VC-Draw Logo" className="w-14 h-14 rounded-2xl mx-auto mb-3 shadow-lg border border-white/25" />
          <h2 className="text-xl font-bold">VC-Draw</h2>
          <p className="text-xs text-blue-100 font-medium mt-0.5">Create. Connect. Visualize.</p>
          <p className="text-[11px] text-blue-200 mt-1">Version 1.0.0 (Windows Desktop Release)</p>
        </div>

        {/* Content */}
        <div className="p-6 space-y-4 text-xs text-slate-600 dark:text-slate-300">
          <div className="p-3 bg-slate-50 dark:bg-slate-800/50 rounded-xl border border-slate-200 dark:border-slate-800 space-y-2">
            <div className="font-semibold text-slate-800 dark:text-slate-100">Credits & Architecture</div>
            <div className="text-[11px]">
              <span className="font-medium text-slate-700 dark:text-slate-200">Creative UX Director, AI-Native UX Architect, Design Director:</span>
              <div className="font-bold text-sm text-blue-600 dark:text-blue-400 mt-0.5">
                Venkatesh Ammireddy
              </div>
            </div>
            <a
              href="https://venkateshcreations.github.io/portfolio/"
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 text-blue-600 hover:underline font-medium text-[11px]"
            >
              <span>View Portfolio</span>
              <ExternalLink className="w-3 h-3" />
            </a>
          </div>

          <div className="space-y-1.5 text-[11px] leading-relaxed">
            <p>
              VC-Draw is an independent open-source offline diagramming desktop application engineered for high-performance visual modeling.
            </p>
            <p>
              Powered by Electron, React, TypeScript, Tailwind CSS, Zustand, and maxGraph (@maxgraph/core).
            </p>
          </div>

          <div className="pt-2 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between text-[11px] text-slate-500">
            <div className="flex items-center gap-1 text-emerald-600 dark:text-emerald-400 font-semibold">
              <ShieldCheck className="w-4 h-4" />
              <span>Strictly Offline Application</span>
            </div>
            <span>MIT License</span>
          </div>
        </div>
      </div>
    </div>
  );
};
