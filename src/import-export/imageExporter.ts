import { jsPDF } from 'jspdf';
import { VCDrawDocument, DiagramPage } from '../types/diagram';
import { SvgRenderer } from '../diagram-engine/svgRenderer';

export interface ExportOptions {
  format: 'png' | 'jpg' | 'svg' | 'pdf' | 'html' | 'xml' | 'json' | 'vcdraw';
  scale: number; // 1, 2, 3, 4
  transparentBackground: boolean;
  backgroundColor: string;
  cropToContent: boolean;
  padding: number;
}

export class ImageExporter {
  /**
   * Generates a clean, standalone, high-fidelity SVG string for the given page.
   */
  public static pageToSvg(page: DiagramPage, options: Partial<ExportOptions> = {}): string {
    return SvgRenderer.generatePageSvg(page, options);
  }

  /**
   * Export to high-resolution PNG / JPEG as Data URL using unified vector rendering
   */
  public static async exportImage(page: DiagramPage, options: ExportOptions): Promise<string> {
    const svgString = SvgRenderer.generatePageSvg(page, options);
    const blob = new Blob([svgString], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(blob);

    return new Promise((resolve, reject) => {
      const img = new Image();
      img.onload = () => {
        const scale = options.scale || 2;
        const canvas = document.createElement('canvas');
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          URL.revokeObjectURL(url);
          reject(new Error('Canvas 2D context not available'));
          return;
        }

        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = 'high';

        if (!options.transparentBackground) {
          ctx.fillStyle = options.backgroundColor || page.settings.backgroundColor || '#ffffff';
          ctx.fillRect(0, 0, canvas.width, canvas.height);
        }

        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        URL.revokeObjectURL(url);

        const mime = options.format === 'jpg' ? 'image/jpeg' : 'image/png';
        resolve(canvas.toDataURL(mime, 0.95));
      };
      img.onerror = (err) => {
        URL.revokeObjectURL(url);
        reject(new Error('Failed to rasterize diagram SVG: ' + String(err)));
      };
      img.src = url;
    });
  }

  /**
   * Export to vector PDF using jsPDF
   */
  public static async exportPdf(page: DiagramPage, options: ExportOptions): Promise<jsPDF> {
    const dataUrl = await this.exportImage(page, {
      ...options,
      format: 'png',
      scale: Math.max(2, options.scale || 2),
      transparentBackground: false,
    });

    const pdf = new jsPDF({
      orientation: page.settings.orientation === 'portrait' ? 'p' : 'l',
      unit: 'pt',
      format: 'a4',
    });

    const pageWidth = pdf.internal.pageSize.getWidth();
    const pageHeight = pdf.internal.pageSize.getHeight();

    // Fit image inside PDF margins
    const margin = 24;
    const maxW = pageWidth - margin * 2;
    const maxH = pageHeight - margin * 2;

    const img = new Image();
    img.src = dataUrl;
    await new Promise((r) => (img.onload = r));

    const aspect = img.width / img.height;
    let renderW = maxW;
    let renderH = maxW / aspect;
    if (renderH > maxH) {
      renderH = maxH;
      renderW = maxH * aspect;
    }

    const posX = margin + (maxW - renderW) / 2;
    const posY = margin + (maxH - renderH) / 2;

    pdf.addImage(dataUrl, 'PNG', posX, posY, renderW, renderH);
    return pdf;
  }

  /**
   * Export to self-contained, responsive HTML presentation page
   */
  public static exportHtml(doc: VCDrawDocument): string {
    const page = doc.pages[doc.activePageIndex] || doc.pages[0];
    const svg = SvgRenderer.generatePageSvg(page);

    return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${SvgRenderer.escapeXml(doc.name)} — VC-Draw</title>
  <style>
    * { box-sizing: border-box; }
    body {
      margin: 0;
      padding: 40px 20px;
      display: flex;
      flex-direction: column;
      justify-content: center;
      align-items: center;
      min-height: 100vh;
      background: #0f172a;
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
      color: #f8fafc;
    }
    .header {
      margin-bottom: 24px;
      text-align: center;
    }
    .header h1 {
      margin: 0 0 6px 0;
      font-size: 20px;
      font-weight: 700;
      letter-spacing: -0.02em;
    }
    .header p {
      margin: 0;
      font-size: 13px;
      color: #94a3b8;
    }
    .diagram-card {
      background: #ffffff;
      padding: 32px;
      border-radius: 16px;
      box-shadow: 0 25px 50px -12px rgba(0, 0, 0, 0.45);
      max-width: 95vw;
      overflow: auto;
      display: flex;
      justify-content: center;
      align-items: center;
    }
    .diagram-card svg {
      max-width: 100%;
      height: auto;
      display: block;
    }
    .footer {
      margin-top: 24px;
      font-size: 12px;
      color: #64748b;
    }
  </style>
</head>
<body>
  <div class="header">
    <h1>${SvgRenderer.escapeXml(doc.name)}</h1>
    <p>Exported with VC-Draw — Offline Diagramming Studio</p>
  </div>
  <div class="diagram-card">
    ${svg}
  </div>
  <div class="footer">
    Created with VC-Draw • Architected by Venkatesh Ammireddy
  </div>
</body>
</html>`;
  }
}
