import React, { useState } from 'react';
import { X, Download, FileImage, FileCode, FileText } from 'lucide-react';
import { useUIStore } from '../../state/uiStore';
import { useDiagramStore } from '../../state/diagramStore';
import { ImageExporter, ExportOptions } from '../../import-export/imageExporter';
import { DrawioConverter } from '../../import-export/drawioConverter';

export const ExportModal: React.FC = () => {
  const exportOpen = useUIStore((s) => s.exportOpen);
  const setExportOpen = useUIStore((s) => s.setExportOpen);
  const document = useDiagramStore((s) => s.document);

  const activePage = document.pages[document.activePageIndex] || document.pages[0];

  const [format, setFormat] = useState<ExportOptions['format']>('png');
  const [scale, setScale] = useState<number>(2);
  const [transparentBackground, setTransparentBackground] = useState<boolean>(false);
  const [backgroundColor, setBackgroundColor] = useState<string>('#ffffff');
  const [cropToContent, setCropToContent] = useState<boolean>(true);
  const [padding, setPadding] = useState<number>(40);
  const [isExporting, setIsExporting] = useState<boolean>(false);

  if (!exportOpen) return null;

  const handleExport = async () => {
    setIsExporting(true);
    try {
      const options: ExportOptions = {
        format,
        scale,
        transparentBackground,
        backgroundColor,
        cropToContent,
        padding,
      };

      const filename = `${document.name.replace(/\s+/g, '_')}.${format === 'jpg' ? 'jpg' : format}`;

      if (format === 'svg') {
        const svgContent = ImageExporter.pageToSvg(activePage, options);
        downloadFile(svgContent, filename, 'image/svg+xml');
      } else if (format === 'png' || format === 'jpg') {
        const dataUrl = await ImageExporter.exportImage(activePage, options);
        downloadDataUrl(dataUrl, filename);
      } else if (format === 'pdf') {
        const pdf = await ImageExporter.exportPdf(activePage, options);
        pdf.save(filename);
      } else if (format === 'html') {
        const html = ImageExporter.exportHtml(document);
        downloadFile(html, filename, 'text/html');
      } else if (format === 'xml') {
        const xml = DrawioConverter.toXml(document);
        downloadFile(xml, `${document.name}.drawio`, 'application/xml');
      } else if (format === 'json' || format === 'vcdraw') {
        const json = JSON.stringify(document, null, 2);
        downloadFile(json, `${document.name}.${format}`, 'application/json');
      }

      setExportOpen(false);
    } catch (err) {
      alert('Export failed: ' + String(err));
    } finally {
      setIsExporting(false);
    }
  };

  const downloadFile = (content: string, filename: string, mime: string) => {
    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    downloadDataUrl(url, filename);
    URL.revokeObjectURL(url);
  };

  const downloadDataUrl = (dataUrl: string, filename: string) => {
    const a = window.document.createElement('a');
    a.href = dataUrl;
    a.download = filename;
    a.click();
  };

  return (
    <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-2xl w-full max-w-lg overflow-hidden animate-in fade-in zoom-in-95 duration-150">
        {/* Header */}
        <div className="p-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Download className="w-5 h-5 text-blue-600" />
            <h2 className="font-bold text-base text-slate-800 dark:text-slate-100">
              Export Diagram
            </h2>
          </div>
          <button
            onClick={() => setExportOpen(false)}
            className="p-1 rounded-full text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Form Body */}
        <div className="p-5 space-y-4 text-xs text-slate-700 dark:text-slate-300">
          {/* Format Selector */}
          <div>
            <label className="font-semibold block mb-2 text-slate-800 dark:text-slate-200">
              Export Format
            </label>
            <div className="grid grid-cols-4 gap-2">
              {[
                { id: 'png', label: 'PNG Image', icon: FileImage },
                { id: 'jpg', label: 'JPEG Image', icon: FileImage },
                { id: 'svg', label: 'Scalable SVG', icon: FileCode },
                { id: 'pdf', label: 'PDF Document', icon: FileText },
                { id: 'html', label: 'HTML Web Page', icon: FileCode },
                { id: 'xml', label: 'draw.io XML', icon: FileCode },
                { id: 'json', label: 'JSON Data', icon: FileCode },
                { id: 'vcdraw', label: '.vcdraw Native', icon: FileCode },
              ].map((f) => {
                const Icon = f.icon;
                const isSelected = format === f.id;
                return (
                  <button
                    key={f.id}
                    onClick={() => setFormat(f.id as any)}
                    className={`p-2 rounded-lg border text-center flex flex-col items-center gap-1 transition-all ${
                      isSelected
                        ? 'border-blue-600 bg-blue-50 dark:bg-blue-950/40 text-blue-600 dark:text-blue-400 font-semibold'
                        : 'border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800'
                    }`}
                  >
                    <Icon className="w-4 h-4" />
                    <span className="text-[10px]">{f.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Raster Scale (PNG / JPG / PDF) */}
          {(format === 'png' || format === 'jpg' || format === 'pdf') && (
            <div>
              <div className="flex justify-between items-center mb-1">
                <span className="font-medium">Resolution Scale</span>
                <span className="font-mono text-blue-600">{scale}x ({scale * 100}%)</span>
              </div>
              <div className="flex gap-2">
                {[1, 2, 3, 4].map((s) => (
                  <button
                    key={s}
                    onClick={() => setScale(s)}
                    className={`flex-1 py-1 rounded border text-xs font-semibold ${
                      scale === s
                        ? 'border-blue-600 bg-blue-600 text-white'
                        : 'border-slate-300 dark:border-slate-700'
                    }`}
                  >
                    {s}x
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Background & Crop */}
          <div className="pt-2 border-t border-slate-200 dark:border-slate-800 space-y-2.5">
            {format !== 'jpg' && format !== 'pdf' && (
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={transparentBackground}
                  onChange={(e) => setTransparentBackground(e.target.checked)}
                  className="rounded text-blue-600"
                />
                <span>Transparent Background</span>
              </label>
            )}

            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={cropToContent}
                onChange={(e) => setCropToContent(e.target.checked)}
                className="rounded text-blue-600"
              />
              <span>Crop to Diagram Content (Tight Bounds)</span>
            </label>

            <div className="flex items-center justify-between pt-1">
              <span>Padding Margins</span>
              <div className="flex items-center gap-1 font-mono">
                <input
                  type="number"
                  min="0"
                  max="200"
                  value={padding}
                  onChange={(e) => setPadding(parseInt(e.target.value) || 0)}
                  className="w-16 px-2 py-0.5 border rounded bg-slate-100 dark:bg-slate-800"
                />
                <span className="text-[10px] text-slate-500">px</span>
              </div>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="p-4 bg-slate-50 dark:bg-slate-800/60 border-t border-slate-200 dark:border-slate-800 flex justify-end gap-2">
          <button
            onClick={() => setExportOpen(false)}
            className="px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-medium hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            Cancel
          </button>
          <button
            onClick={handleExport}
            disabled={isExporting}
            className="px-5 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs font-semibold shadow-md flex items-center gap-1.5 disabled:opacity-50"
          >
            <Download className="w-4 h-4" />
            {isExporting ? 'Generating...' : `Export ${format.toUpperCase()}`}
          </button>
        </div>
      </div>
    </div>
  );
};
