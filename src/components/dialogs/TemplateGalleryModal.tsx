import React, { useMemo, useState } from 'react';
import { X, Check, Compass, Search, Sparkles } from 'lucide-react';
import { useUIStore } from '../../state/uiStore';
import { useDiagramStore } from '../../state/diagramStore';
import { TEMPLATES, DiagramTemplate } from '../../templates/templateList';
import { SvgRenderer } from '../../diagram-engine/svgRenderer';

const CATEGORIES = [
  'All',
  'Flowchart',
  'Architecture',
  'Database & ER',
  'UML & Software',
  'Mind Map',
  'Business & Org',
];

export const TemplateGalleryModal: React.FC = () => {
  const templatesOpen = useUIStore((s) => s.templatesOpen);
  const setTemplatesOpen = useUIStore((s) => s.setTemplatesOpen);
  const setDocument = useDiagramStore((s) => s.setDocument);

  const [selectedCategory, setSelectedCategory] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');

  // Pre-render crisp miniature SVG previews for all templates
  const templatePreviews = useMemo(() => {
    const map: Record<string, string> = {};
    TEMPLATES.forEach((tmpl) => {
      const doc = tmpl.createDocument();
      const page = doc.pages[0];
      if (page) {
        const svg = SvgRenderer.generatePageSvg(page, {
          transparentBackground: true,
          cropToContent: true,
          padding: 24,
        });
        map[tmpl.id] = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
      }
    });
    return map;
  }, []);

  if (!templatesOpen) return null;

  const filtered = TEMPLATES.filter((t) => {
    const matchesCat = selectedCategory === 'All' || t.category === selectedCategory;
    const q = searchQuery.trim().toLowerCase();
    const matchesSearch =
      !q ||
      t.title.toLowerCase().includes(q) ||
      t.description.toLowerCase().includes(q) ||
      t.category.toLowerCase().includes(q);
    return matchesCat && matchesSearch;
  });

  const handleApplyTemplate = (tmpl: DiagramTemplate) => {
    const doc = tmpl.createDocument();
    setDocument(doc);
    setTemplatesOpen(false);
  };

  return (
    <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-2xl w-full max-w-5xl h-[84vh] flex flex-col overflow-hidden animate-in fade-in zoom-in-95 duration-150">
        {/* Header */}
        <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-blue-50 dark:bg-blue-950/60 border border-blue-200 dark:border-blue-800 flex items-center justify-center">
              <Compass className="w-4 h-4 text-blue-600 dark:text-blue-400" />
            </div>
            <div>
              <h2 className="font-bold text-base text-slate-800 dark:text-slate-100 leading-tight">
                Diagram Template Gallery
              </h2>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                Start faster with {TEMPLATES.length} editable, offline-ready starter diagrams
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search templates..."
                className="pl-8 pr-3 py-1.5 w-52 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-200 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/40 focus:border-blue-500"
              />
            </div>
            <button
              onClick={() => setTemplatesOpen(false)}
              className="p-1.5 rounded-full text-slate-400 hover:text-slate-600 hover:bg-slate-100 dark:hover:bg-slate-800 dark:hover:text-slate-200 transition-colors"
              title="Close"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Categories Bar */}
        <div className="px-5 py-2.5 border-b border-slate-200 dark:border-slate-800 flex items-center gap-1.5 bg-slate-50 dark:bg-slate-800/40 overflow-x-auto">
          {CATEGORIES.map((cat) => {
            const count =
              cat === 'All'
                ? TEMPLATES.length
                : TEMPLATES.filter((t) => t.category === cat).length;
            return (
              <button
                key={cat}
                onClick={() => setSelectedCategory(cat)}
                className={`px-3 py-1 rounded-full text-xs font-medium transition-colors whitespace-nowrap flex items-center gap-1.5 ${
                  selectedCategory === cat
                    ? 'bg-blue-600 text-white shadow-sm'
                    : 'text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
                }`}
              >
                <span>{cat}</span>
                <span
                  className={`text-[10px] px-1.5 py-0.2 rounded-full ${
                    selectedCategory === cat
                      ? 'bg-blue-500 text-white'
                      : 'bg-slate-200 dark:bg-slate-700 text-slate-500 dark:text-slate-400'
                  }`}
                >
                  {count}
                </span>
              </button>
            );
          })}
        </div>

        {/* Template Grid */}
        <div className="flex-1 p-5 overflow-y-auto bg-slate-50/50 dark:bg-slate-950/30">
          {filtered.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-slate-400 gap-2">
              <Sparkles className="w-8 h-8 text-slate-300 dark:text-slate-600" />
              <p className="text-sm font-medium">No templates match &ldquo;{searchQuery}&rdquo;</p>
              <button
                onClick={() => {
                  setSearchQuery('');
                  setSelectedCategory('All');
                }}
                className="text-xs text-blue-600 hover:underline"
              >
                Reset filters
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {filtered.map((tmpl) => (
                <div
                  key={tmpl.id}
                  onDoubleClick={() => handleApplyTemplate(tmpl)}
                  className="border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden hover:border-blue-500 hover:shadow-xl transition-all flex flex-col bg-white dark:bg-slate-800/90 group"
                >
                  {/* Live Vector SVG Preview Stage */}
                  <div className="h-40 bg-white dark:bg-slate-900 canvas-grid-dots flex items-center justify-center p-3 border-b border-slate-200 dark:border-slate-800 relative overflow-hidden">
                    {templatePreviews[tmpl.id] && (
                      <img
                        src={templatePreviews[tmpl.id]}
                        alt={`${tmpl.title} preview`}
                        className="w-full h-full object-contain group-hover:scale-[1.03] transition-transform duration-200 pointer-events-none select-none"
                      />
                    )}
                    <div className="absolute top-2 right-2 px-2 py-0.5 rounded-md text-[10px] font-semibold bg-blue-50/95 dark:bg-blue-900/80 text-blue-700 dark:text-blue-300 border border-blue-200/70 dark:border-blue-700/60 backdrop-blur-sm">
                      {tmpl.category}
                    </div>
                  </div>

                  {/* Info & Apply */}
                  <div className="p-3.5 flex-1 flex flex-col justify-between">
                    <div>
                      <h3 className="font-semibold text-sm text-slate-800 dark:text-slate-100 group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors">
                        {tmpl.title}
                      </h3>
                      <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 line-clamp-2 leading-relaxed">
                        {tmpl.description}
                      </p>
                    </div>
                    <button
                      onClick={() => handleApplyTemplate(tmpl)}
                      className="mt-3 w-full py-1.5 bg-blue-50 dark:bg-blue-950/40 text-blue-600 dark:text-blue-400 border border-blue-200 dark:border-blue-800 hover:bg-blue-600 hover:text-white hover:border-blue-600 rounded-lg text-xs font-semibold transition-all flex items-center justify-center gap-1.5"
                    >
                      <Check className="w-3.5 h-3.5" />
                      Use Template
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
