import { DiagramElement, DiagramPage, ShapeStyle, ConnectorStyle, DiagramPoint } from '../types/diagram';

export interface ConnectorRouteResult {
  d: string;
  midX: number;
  midY: number;
  startPoint: DiagramPoint;
  endPoint: DiagramPoint;
  arrowAngle: number; // in degrees
  arrowHeadPoints: string; // polygon points string
}

export class SvgRenderer {
  /**
   * Calculate 4 cardinal anchor points (North, East, South, West) for any shape bounds
   */
  public static getShapeAnchors(b: { x: number; y: number; width: number; height: number }): {
    n: DiagramPoint;
    e: DiagramPoint;
    s: DiagramPoint;
    w: DiagramPoint;
  } {
    return {
      n: { x: b.x + b.width / 2, y: b.y },
      e: { x: b.x + b.width, y: b.y + b.height / 2 },
      s: { x: b.x + b.width / 2, y: b.y + b.height },
      w: { x: b.x, y: b.y + b.height / 2 },
    };
  }

  /**
   * Find closest anchor point from a given coordinate
   */
  public static getClosestAnchor(
    point: DiagramPoint,
    b: { x: number; y: number; width: number; height: number }
  ): { anchor: 'n' | 'e' | 's' | 'w'; point: DiagramPoint } {
    const anchors = this.getShapeAnchors(b);
    let closestKey: 'n' | 'e' | 's' | 'w' = 'w';
    let minDist = Infinity;
    (Object.keys(anchors) as Array<'n' | 'e' | 's' | 'w'>).forEach((key) => {
      const a = anchors[key];
      const dist = Math.hypot(point.x - a.x, point.y - a.y);
      if (dist < minDist) {
        minDist = dist;
        closestKey = key;
      }
    });
    return { anchor: closestKey, point: anchors[closestKey] };
  }

  /**
   * Computes clean, human-quality connector routing with exact docking anchors,
   * proper orthogonal turns, midpoint label coordinates, and razor-sharp arrowheads.
   */
  public static computeConnectorRoute(
    src: DiagramElement,
    tgt: DiagramElement,
    connStyle: ConnectorStyle = {}
  ): ConnectorRouteResult {
    const srcAnchors = this.getShapeAnchors(src.bounds);
    const tgtAnchors = this.getShapeAnchors(tgt.bounds);

    const srcCenter = { x: src.bounds.x + src.bounds.width / 2, y: src.bounds.y + src.bounds.height / 2 };
    const tgtCenter = { x: tgt.bounds.x + tgt.bounds.width / 2, y: tgt.bounds.y + tgt.bounds.height / 2 };

    const dx = tgtCenter.x - srcCenter.x;
    const dy = tgtCenter.y - srcCenter.y;

    let start = srcAnchors.e;
    let end = tgtAnchors.w;
    let arrowAngle = 0; // degrees

    if (Math.abs(dx) >= Math.abs(dy)) {
      if (dx >= 0) {
        start = srcAnchors.e;
        end = tgtAnchors.w;
        arrowAngle = 0;
      } else {
        start = srcAnchors.w;
        end = tgtAnchors.e;
        arrowAngle = 180;
      }
    } else {
      if (dy >= 0) {
        start = srcAnchors.s;
        end = tgtAnchors.n;
        arrowAngle = 90;
      } else {
        start = srcAnchors.n;
        end = tgtAnchors.s;
        arrowAngle = -90;
      }
    }

    const sx = start.x;
    const sy = start.y;
    const tx = end.x;
    const ty = end.y;

    let d = '';
    let midX = (sx + tx) / 2;
    let midY = (sy + ty) / 2;

    if (connStyle.curved) {
      const mx = (sx + tx) / 2;
      const my = (sy + ty) / 2 - 25;
      d = `M ${sx} ${sy} Q ${mx} ${my} ${tx} ${ty}`;
      midX = mx;
      midY = my;
      arrowAngle = (Math.atan2(ty - my, tx - mx) * 180) / Math.PI;
    } else if (connStyle.edgeStyle === 'straight') {
      d = `M ${sx} ${sy} L ${tx} ${ty}`;
      midX = (sx + tx) / 2;
      midY = (sy + ty) / 2;
      arrowAngle = (Math.atan2(ty - sy, tx - sx) * 180) / Math.PI;
    } else {
      // Clean Orthogonal / Elbow Routing
      if (Math.abs(dx) >= Math.abs(dy)) {
        // Horizontal dominance: Exit horizontally, turn vertically, enter horizontally
        const mx = Math.round((sx + tx) / 2);
        d = `M ${sx} ${sy} L ${mx} ${sy} L ${mx} ${ty} L ${tx} ${ty}`;
        midX = mx;
        midY = (sy + ty) / 2;
        arrowAngle = tx >= mx ? 0 : 180;
      } else {
        // Vertical dominance: Exit vertically, turn horizontally, enter vertically
        const my = Math.round((sy + ty) / 2);
        d = `M ${sx} ${sy} L ${sx} ${my} L ${tx} ${my} L ${tx} ${ty}`;
        midX = (sx + tx) / 2;
        midY = my;
        arrowAngle = ty >= my ? 90 : -90;
      }
    }

    // Explicit arrowhead polygon computation:
    // Arrowhead tip is at (tx, ty), pointing at arrowAngle
    const rad = (arrowAngle * Math.PI) / 180;
    const arrowLen = 9;
    const arrowHalfWidth = 5;

    // Tip point
    const tipX = tx;
    const tipY = ty;

    // Base center
    const baseX = tx - arrowLen * Math.cos(rad);
    const baseY = ty - arrowLen * Math.sin(rad);

    // Left and right wings
    const leftX = baseX - arrowHalfWidth * Math.sin(rad);
    const leftY = baseY + arrowHalfWidth * Math.cos(rad);

    const rightX = baseX + arrowHalfWidth * Math.sin(rad);
    const rightY = baseY - arrowHalfWidth * Math.cos(rad);

    const arrowHeadPoints = `${tipX.toFixed(1)},${tipY.toFixed(1)} ${leftX.toFixed(1)},${leftY.toFixed(1)} ${rightX.toFixed(1)},${rightY.toFixed(1)}`;

    return {
      d,
      midX,
      midY,
      startPoint: start,
      endPoint: end,
      arrowAngle,
      arrowHeadPoints,
    };
  }

  /**
   * Generates SVG XML markup for any shape
   */
  public static renderShapeXml(el: DiagramElement): string {
    const { x, y, width: w, height: h } = el.bounds;
    const s = el.style || {};
    const fill = s.fillColor || '#eff6ff';
    const stroke = s.strokeColor || '#3b82f6';
    const strokeWidth = s.strokeWidth ?? 2;
    const rx = s.rounded ? (s.cornerRadius || 10) : 0;
    const fontColor = s.fontColor || '#1e293b';
    const fontSize = s.fontSize || 13;
    const rotation = s.rotation || 0;
    const dash = s.strokePattern === 'dashed' ? ' stroke-dasharray="5 5"' : '';

    const transform = rotation ? ` transform="rotate(${rotation} ${x + w / 2} ${y + h / 2})"` : '';
    const parts: string[] = [];

    parts.push(`  <g id="${el.id}"${transform}>`);

    if (el.shapeType === 'ellipse' || el.shapeType === 'circle') {
      parts.push(`    <ellipse cx="${x + w / 2}" cy="${y + h / 2}" rx="${w / 2}" ry="${h / 2}" fill="${fill}" stroke="${stroke}" stroke-width="${strokeWidth}"${dash} />`);
    } else if (el.shapeType === 'diamond') {
      parts.push(`    <polygon points="${x + w / 2},${y} ${x + w},${y + h / 2} ${x + w / 2},${y + h} ${x},${y + h / 2}" fill="${fill}" stroke="${stroke}" stroke-width="${strokeWidth}"${dash} />`);
    } else if (el.shapeType === 'triangle') {
      parts.push(`    <polygon points="${x + w / 2},${y} ${x + w},${y + h} ${x},${y + h}" fill="${fill}" stroke="${stroke}" stroke-width="${strokeWidth}"${dash} />`);
    } else if (el.shapeType === 'cylinder' || el.shapeType === 'database') {
      const ry = Math.min(12, h / 4);
      parts.push(`    <path d="M ${x} ${y + ry} L ${x} ${y + h - ry} A ${w / 2} ${ry} 0 0 0 ${x + w} ${y + h - ry} L ${x + w} ${y + ry} Z" fill="${fill}" stroke="${stroke}" stroke-width="${strokeWidth}"${dash} />`);
      parts.push(`    <ellipse cx="${x + w / 2}" cy="${y + ry}" rx="${w / 2}" ry="${ry}" fill="${fill}" stroke="${stroke}" stroke-width="${strokeWidth}" />`);
      parts.push(`    <ellipse cx="${x + w / 2}" cy="${y + h - ry}" rx="${w / 2}" ry="${ry}" fill="none" stroke="${stroke}" stroke-width="${strokeWidth}" />`);
    } else if (el.shapeType === 'cloud') {
      const cw = w;
      const ch = h;
      parts.push(`    <path d="M ${x + cw * 0.25} ${y + ch * 0.75} A ${cw * 0.2} ${ch * 0.25} 0 0 1 ${x + cw * 0.2} ${y + ch * 0.4} A ${cw * 0.25} ${ch * 0.3} 0 0 1 ${x + cw * 0.55} ${y + ch * 0.25} A ${cw * 0.3} ${ch * 0.3} 0 0 1 ${x + cw * 0.85} ${y + ch * 0.45} A ${cw * 0.2} ${ch * 0.25} 0 0 1 ${x + cw * 0.8} ${y + ch * 0.75} Z" fill="${fill}" stroke="${stroke}" stroke-width="${strokeWidth}"${dash} />`);
    } else if (el.shapeType === 'document') {
      const wave = Math.min(12, h / 8);
      parts.push(`    <path d="M ${x} ${y} L ${x + w} ${y} L ${x + w} ${y + h - wave} Q ${x + w * 0.75} ${y + h} ${x + w * 0.5} ${y + h - wave} T ${x} ${y + h - wave} Z" fill="${fill}" stroke="${stroke}" stroke-width="${strokeWidth}"${dash} />`);
    } else if (el.shapeType === 'actor') {
      const headR = Math.min(14, w / 4);
      const neckY = y + headR * 2 + 2;
      const waistY = y + h * 0.65;
      parts.push(`    <circle cx="${x + w / 2}" cy="${y + headR + 2}" r="${headR}" fill="${fill}" stroke="${stroke}" stroke-width="${strokeWidth}" />`);
      parts.push(`    <line x1="${x + w / 2}" y1="${neckY}" x2="${x + w / 2}" y2="${waistY}" stroke="${stroke}" stroke-width="${strokeWidth}" />`);
      parts.push(`    <line x1="${x + 4}" y1="${neckY + 10}" x2="${x + w - 4}" y2="${neckY + 10}" stroke="${stroke}" stroke-width="${strokeWidth}" />`);
      parts.push(`    <line x1="${x + w / 2}" y1="${waistY}" x2="${x + 8}" y2="${y + h - 2}" stroke="${stroke}" stroke-width="${strokeWidth}" />`);
      parts.push(`    <line x1="${x + w / 2}" y1="${waistY}" x2="${x + w - 8}" y2="${y + h - 2}" stroke="${stroke}" stroke-width="${strokeWidth}" />`);
    } else if (el.shapeType === 'hexagon') {
      const step = w * 0.2;
      parts.push(`    <polygon points="${x + step},${y} ${x + w - step},${y} ${x + w},${y + h / 2} ${x + w - step},${y + h} ${x + step},${y + h} ${x},${y + h / 2}" fill="${fill}" stroke="${stroke}" stroke-width="${strokeWidth}"${dash} />`);
    } else if (el.shapeType === 'parallelogram') {
      const skew = w * 0.2;
      parts.push(`    <polygon points="${x + skew},${y} ${x + w},${y} ${x + w - skew},${y + h} ${x},${y + h}" fill="${fill}" stroke="${stroke}" stroke-width="${strokeWidth}"${dash} />`);
    } else if (el.shapeType === 'callout') {
      parts.push(`    <path d="M ${x + rx} ${y} L ${x + w - rx} ${y} Q ${x + w} ${y} ${x + w} ${y + rx} L ${x + w} ${y + h - 18 - rx} Q ${x + w} ${y + h - 18} ${x + w - rx} ${y + h - 18} L ${x + 36} ${y + h - 18} L ${x + 20} ${y + h} L ${x + 22} ${y + h - 18} L ${x + rx} ${y + h - 18} Q ${x} ${y + h - 18} ${x} ${y + h - 18 - rx} L ${x} ${y + rx} Q ${x} ${y} ${x + rx} ${y} Z" fill="${fill}" stroke="${stroke}" stroke-width="${strokeWidth}"${dash} />`);
    } else {
      // Default: clean rectangle / rounded rectangle
      parts.push(`    <rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${rx}" fill="${fill}" stroke="${stroke}" stroke-width="${strokeWidth}"${dash} />`);
    }

    // Label Rendering
    if (el.label) {
      const lines = el.label.split('\n');
      const startY = y + h / 2 - ((lines.length - 1) * (fontSize * 1.25)) / 2 + 4;
      const isBold = s.fontStyle?.bold ? ' font-weight="bold"' : '';
      const isItalic = s.fontStyle?.italic ? ' font-style="italic"' : '';

      parts.push(`    <text x="${x + w / 2}" y="${startY}" font-family="${s.fontFamily || 'sans-serif'}" font-size="${fontSize}" fill="${fontColor}" text-anchor="middle"${isBold}${isItalic}>`);
      lines.forEach((line, idx) => {
        parts.push(`      <tspan x="${x + w / 2}" dy="${idx === 0 ? 0 : fontSize * 1.25}">${this.escapeXml(line)}</tspan>`);
      });
      parts.push(`    </text>`);
    }

    parts.push(`  </g>`);
    return parts.join('\n');
  }

  /**
   * Generates SVG XML markup for any connector with solid arrowhead & opaque label badge
   */
  public static renderConnectorXml(
    conn: DiagramElement,
    src: DiagramElement,
    tgt: DiagramElement
  ): string {
    const s = (conn.style || {}) as ConnectorStyle;
    const stroke = s.strokeColor || '#3b82f6';
    const strokeWidth = s.strokeWidth || 2;
    const route = this.computeConnectorRoute(src, tgt, s);

    const parts: string[] = [];
    parts.push(`  <g id="${conn.id}">`);

    // Visible connector path
    const dash = s.strokePattern === 'dashed' ? ' stroke-dasharray="5 5"' : '';
    parts.push(`    <path d="${route.d}" fill="none" stroke="${stroke}" stroke-width="${strokeWidth}"${dash} />`);

    // Razor-sharp solid arrowhead docked at target border
    parts.push(`    <polygon points="${route.arrowHeadPoints}" fill="${stroke}" stroke="${stroke}" stroke-width="1" />`);

    // Connector Label with Opaque Badge (prevents lines cutting through text!)
    if (conn.label) {
      const labelW = Math.max(36, conn.label.length * 7.5 + 16);
      const labelH = 20;
      const lx = route.midX - labelW / 2;
      const ly = route.midY - labelH / 2;

      parts.push(`    <g transform="translate(${lx}, ${ly})">`);
      parts.push(`      <rect x="0" y="0" width="${labelW}" height="${labelH}" rx="4" fill="#ffffff" stroke="#cbd5e1" stroke-width="1" />`);
      parts.push(`      <text x="${labelW / 2}" y="14" font-family="sans-serif" font-size="11" fill="#1e293b" font-weight="500" text-anchor="middle">${this.escapeXml(conn.label)}</text>`);
      parts.push(`    </g>`);
    }

    parts.push(`  </g>`);
    return parts.join('\n');
  }

  /**
   * Generates a complete, standalone, production-quality SVG document string for a page
   */
  public static generatePageSvg(
    page: DiagramPage,
    options: {
      transparentBackground?: boolean;
      backgroundColor?: string;
      cropToContent?: boolean;
      padding?: number;
    } = {}
  ): string {
    const elements = Object.values(page.elements);
    const padding = options.padding ?? 40;

    let minX = Infinity;
    let minY = Infinity;
    let maxX = -Infinity;
    let maxY = -Infinity;

    if (elements.length > 0 && options.cropToContent !== false) {
      for (const el of elements) {
        if (el.type === 'connector') {
          // If connector, calculate its midX, midY to include label in crop bounds
          const src = el.sourceId ? page.elements[el.sourceId] : null;
          const tgt = el.targetId ? page.elements[el.targetId] : null;
          if (src && tgt) {
            const route = this.computeConnectorRoute(src, tgt, el.style);
            minX = Math.min(minX, route.startPoint.x, route.endPoint.x, route.midX);
            minY = Math.min(minY, route.startPoint.y, route.endPoint.y, route.midY);
            maxX = Math.max(maxX, route.startPoint.x, route.endPoint.x, route.midX);
            maxY = Math.max(maxY, route.startPoint.y, route.endPoint.y, route.midY);
          }
          continue;
        }
        minX = Math.min(minX, el.bounds.x);
        minY = Math.min(minY, el.bounds.y);
        maxX = Math.max(maxX, el.bounds.x + el.bounds.width);
        maxY = Math.max(maxY, el.bounds.y + el.bounds.height);
      }
    }

    if (!isFinite(minX) || !isFinite(minY)) {
      minX = 0;
      minY = 0;
      maxX = page.settings.width || 1200;
      maxY = page.settings.height || 800;
    }

    const viewBoxX = Math.floor(minX - padding);
    const viewBoxY = Math.floor(minY - padding);
    const width = Math.max(200, Math.ceil(maxX - minX + padding * 2));
    const height = Math.max(200, Math.ceil(maxY - minY + padding * 2));

    const bgFill = options.transparentBackground
      ? 'none'
      : (options.backgroundColor || page.settings.backgroundColor || '#ffffff');

    const svgParts: string[] = [
      `<?xml version="1.0" encoding="UTF-8"?>`,
      `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${viewBoxX} ${viewBoxY} ${width} ${height}" width="${width}" height="${height}">`,
      `  <defs>`,
      `    <style>`,
      `      text { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif; }`,
      `    </style>`,
      `  </defs>`,
    ];

    if (bgFill !== 'none') {
      svgParts.push(`  <rect x="${viewBoxX}" y="${viewBoxY}" width="${width}" height="${height}" fill="${bgFill}" />`);
    }

    // 1. Render connectors first (lines pass behind shape surfaces)
    for (const el of elements) {
      if (el.type !== 'connector') continue;
      const src = el.sourceId ? page.elements[el.sourceId] : null;
      const tgt = el.targetId ? page.elements[el.targetId] : null;
      if (!src || !tgt) continue;
      svgParts.push(this.renderConnectorXml(el, src, tgt));
    }

    // 2. Render shapes and freehand ink strokes
    for (const el of elements) {
      if (el.type === 'connector') continue;
      if (el.type === 'freehand') {
        const s = el.style || {};
        const stroke = s.strokeColor || '#2563eb';
        const strokeWidth = s.strokeWidth || 3;
        const opacity = s.opacity ?? 1;
        svgParts.push(`  <path id="${el.id}" d="${el.svgPath || ''}" fill="none" stroke="${stroke}" stroke-width="${strokeWidth}" stroke-linecap="round" stroke-linejoin="round" opacity="${opacity}" />`);
        continue;
      }
      svgParts.push(this.renderShapeXml(el));
    }

    svgParts.push(`</svg>`);
    return svgParts.join('\n');
  }

  public static escapeXml(str: string): string {
    return str
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&apos;');
  }
}
