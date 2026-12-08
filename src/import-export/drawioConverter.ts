import { VCDrawDocument, DiagramPage, DiagramElement, ShapeStyle, ConnectorStyle } from '../types/diagram';

export class DrawioConverter {
  /**
   * Convert draw.io XML to VC-Draw document
   */
  public static fromXml(xmlString: string, docName = 'Imported draw.io Diagram'): VCDrawDocument {
    let parser: any;
    if (typeof DOMParser !== 'undefined') {
      parser = new DOMParser();
    } else {
      // In Node.js / test environments
      try {
        const { DOMParser: XmldomParser } = require('@xmldom/xmldom');
        parser = new XmldomParser();
      } catch {
        throw new Error('DOMParser not available in this environment');
      }
    }

    const xmlDoc = parser.parseFromString(xmlString, 'text/xml');
    const pages: DiagramPage[] = [];

    // Check for <diagram> elements (multi-page draw.io file)
    const diagramNodes = xmlDoc.getElementsByTagName('diagram');
    if (diagramNodes && diagramNodes.length > 0) {
      for (let i = 0; i < diagramNodes.length; i++) {
        const diagNode = diagramNodes[i];
        const pageName = diagNode.getAttribute('name') || `Page ${i + 1}`;
        const modelNodes = diagNode.getElementsByTagName('mxGraphModel');
        if (modelNodes && modelNodes.length > 0) {
          pages.push(this.parseMxGraphModel(modelNodes[0], pageName));
        } else {
          // Check for base64 / URL encoded model
          const modelXml = diagNode.textContent || '';
          try {
            const decoded = decodeURIComponent(atob(modelXml));
            const innerDoc = parser.parseFromString(decoded, 'text/xml');
            const innerModels = innerDoc.getElementsByTagName('mxGraphModel');
            if (innerModels && innerModels.length > 0) {
              pages.push(this.parseMxGraphModel(innerModels[0], pageName));
            }
          } catch {
            pages.push(this.createEmptyPage(pageName));
          }
        }
      }
    } else {
      // Single diagram, look directly for <mxGraphModel>
      const modelNodes = xmlDoc.getElementsByTagName('mxGraphModel');
      if (modelNodes && modelNodes.length > 0) {
        pages.push(this.parseMxGraphModel(modelNodes[0], 'Page 1'));
      }
    }

    if (pages.length === 0) {
      throw new Error('No valid mxGraphModel found in XML file.');
    }

    const now = Date.now();
    return {
      version: '1.0.0',
      id: 'doc-' + Math.random().toString(36).substring(2, 9),
      name: docName,
      createdAt: now,
      updatedAt: now,
      pages,
      activePageIndex: 0,
    };
  }

  private static parseMxGraphModel(modelNode: any, pageName: string): DiagramPage {
    const elements: Record<string, DiagramElement> = {};
    const rootElementIds: string[] = [];
    const layerId = 'layer-default';

    const cellNodes = modelNode.getElementsByTagName('mxCell');
    for (let i = 0; i < cellNodes.length; i++) {
      const cell = cellNodes[i];
      const id = cell.getAttribute('id');
      if (!id || id === '0' || id === '1') continue; // root containers in mxGraph

      const value = cell.getAttribute('value') || '';
      const styleStr = cell.getAttribute('style') || '';
      const isVertex = cell.getAttribute('vertex') === '1';
      const isEdge = cell.getAttribute('edge') === '1';
      const source = cell.getAttribute('source') || undefined;
      const target = cell.getAttribute('target') || undefined;

      const geoNodes = cell.getElementsByTagName('mxGeometry');
      const geo = geoNodes && geoNodes.length > 0 ? geoNodes[0] : null;
      const x = geo ? parseFloat(geo.getAttribute('x') || '0') : 0;
      const y = geo ? parseFloat(geo.getAttribute('y') || '0') : 0;
      const width = geo ? parseFloat(geo.getAttribute('width') || '100') : 100;
      const height = geo ? parseFloat(geo.getAttribute('height') || '60') : 60;

      const parsedStyle = this.parseStyleString(styleStr);

      if (isVertex) {
        elements[id] = {
          id,
          type: 'shape',
          shapeType: parsedStyle.shapeType || 'rectangle',
          label: value,
          bounds: { x, y, width, height },
          style: parsedStyle.style,
          layerId,
        };
        rootElementIds.push(id);
      } else if (isEdge) {
        elements[id] = {
          id,
          type: 'connector',
          label: value,
          bounds: { x: 0, y: 0, width: 0, height: 0 },
          sourceId: source,
          targetId: target,
          style: {
            ...parsedStyle.style,
            edgeStyle: (parsedStyle.style as any).edgeStyle || 'orthogonal',
          },
          layerId,
        };
        rootElementIds.push(id);
      }
    }

    return {
      id: 'page-' + Math.random().toString(36).substring(2, 9),
      name: pageName,
      elements,
      rootElementIds,
      layers: [{ id: layerId, name: 'Main', visible: true, locked: false }],
      activeLayerId: layerId,
      settings: {
        width: 1920,
        height: 1080,
        gridSize: 10,
        gridColor: '#e2e8f0',
        backgroundColor: '#ffffff',
        showGrid: true,
        showRulers: true,
        showGuides: true,
        pageVisible: true,
        pageFormat: 'A4',
        orientation: 'landscape',
        zoom: 1,
        viewOffset: { x: 50, y: 50 },
      },
    };
  }

  private static parseStyleString(styleStr: string): { shapeType: string; style: ShapeStyle & ConnectorStyle } {
    const parts = styleStr.split(';').map((s) => s.trim()).filter(Boolean);
    const style: ShapeStyle & ConnectorStyle = {};
    let shapeType = 'rectangle';

    for (const part of parts) {
      const [key, val] = part.split('=');
      if (!val && key) {
        if (key === 'rounded') style.rounded = true;
        else if (key === 'ellipse') shapeType = 'ellipse';
        else if (key === 'rhombus') shapeType = 'diamond';
        else if (key === 'triangle') shapeType = 'triangle';
        else if (key === 'cylinder') shapeType = 'cylinder';
        else if (key === 'cloud') shapeType = 'cloud';
        else if (key === 'actor') shapeType = 'actor';
        continue;
      }
      if (key === 'shape') {
        if (val.includes('ellipse')) shapeType = 'ellipse';
        else if (val.includes('rhombus')) shapeType = 'diamond';
        else if (val.includes('cylinder')) shapeType = 'cylinder';
        else if (val.includes('cloud')) shapeType = 'cloud';
        else if (val.includes('actor')) shapeType = 'actor';
        else shapeType = val;
      } else if (key === 'fillColor') style.fillColor = val;
      else if (key === 'strokeColor') style.strokeColor = val;
      else if (key === 'strokeWidth') style.strokeWidth = parseFloat(val);
      else if (key === 'fontColor') style.fontColor = val;
      else if (key === 'fontSize') style.fontSize = parseFloat(val);
      else if (key === 'fontFamily') style.fontFamily = val;
      else if (key === 'rounded') style.rounded = val === '1';
      else if (key === 'shadow') style.shadow = val === '1';
      else if (key === 'edgeStyle') {
        if (val.includes('orthogonal')) style.edgeStyle = 'orthogonal';
        else if (val.includes('elbow')) style.edgeStyle = 'elbow';
        else if (val.includes('entity')) style.edgeStyle = 'entityRelation';
        else style.edgeStyle = 'straight';
      }
    }

    return { shapeType, style };
  }

  /**
   * Export VC-Draw document to draw.io compatible XML
   */
  public static toXml(doc: VCDrawDocument): string {
    const xmlLines: string[] = [];
    xmlLines.push('<mxfile host="VC-Draw" version="1.0.0">');

    doc.pages.forEach((page) => {
      xmlLines.push(`  <diagram id="${page.id}" name="${this.escapeXml(page.name)}">`);
      xmlLines.push('    <mxGraphModel dx="1422" dy="794" grid="1" gridSize="10" guides="1" tooltips="1" connect="1" arrows="1" fold="1" page="1" pageScale="1" pageWidth="827" pageHeight="1169">');
      xmlLines.push('      <root>');
      xmlLines.push('        <mxCell id="0" />');
      xmlLines.push('        <mxCell id="1" parent="0" />');

      for (const el of Object.values(page.elements)) {
        if (el.type === 'connector') {
          const style = this.buildDrawioEdgeStyle(el);
          const srcAttr = el.sourceId ? ` source="${el.sourceId}"` : '';
          const tgtAttr = el.targetId ? ` target="${el.targetId}"` : '';
          xmlLines.push(
            `        <mxCell id="${el.id}" value="${this.escapeXml(el.label)}" style="${style}" edge="1" parent="1"${srcAttr}${tgtAttr}>`
          );
          xmlLines.push('          <mxGeometry relative="1" as="geometry" />');
          xmlLines.push('        </mxCell>');
        } else {
          const style = this.buildDrawioVertexStyle(el);
          xmlLines.push(
            `        <mxCell id="${el.id}" value="${this.escapeXml(el.label)}" style="${style}" vertex="1" parent="1">`
          );
          xmlLines.push(
            `          <mxGeometry x="${el.bounds.x}" y="${el.bounds.y}" width="${el.bounds.width}" height="${el.bounds.height}" as="geometry" />`
          );
          xmlLines.push('        </mxCell>');
        }
      }

      xmlLines.push('      </root>');
      xmlLines.push('    </mxGraphModel>');
      xmlLines.push('  </diagram>');
    });

    xmlLines.push('</mxfile>');
    return xmlLines.join('\n');
  }

  private static buildDrawioVertexStyle(el: DiagramElement): string {
    const parts: string[] = [];
    const s = el.style || {};

    if (el.shapeType === 'rounded') parts.push('rounded=1');
    else if (el.shapeType === 'ellipse' || el.shapeType === 'circle') parts.push('ellipse');
    else if (el.shapeType === 'diamond') parts.push('rhombus');
    else if (el.shapeType === 'triangle') parts.push('triangle');
    else if (el.shapeType === 'cylinder') parts.push('shape=cylinder');
    else if (el.shapeType === 'cloud') parts.push('ellipse;shape=cloud');
    else if (el.shapeType === 'actor') parts.push('shape=actor');

    if (s.fillColor) parts.push(`fillColor=${s.fillColor}`);
    if (s.strokeColor) parts.push(`strokeColor=${s.strokeColor}`);
    if (s.strokeWidth) parts.push(`strokeWidth=${s.strokeWidth}`);
    if (s.fontColor) parts.push(`fontColor=${s.fontColor}`);
    if (s.fontSize) parts.push(`fontSize=${s.fontSize}`);
    if (s.fontFamily) parts.push(`fontFamily=${s.fontFamily}`);
    if (s.shadow) parts.push('shadow=1');

    return parts.join(';');
  }

  private static buildDrawioEdgeStyle(el: DiagramElement): string {
    const parts: string[] = ['edgeStyle=orthogonalEdgeStyle', 'rounded=0', 'orthogonalLoop=1', 'jettySize=auto', 'html=1'];
    const s = (el.style || {}) as ConnectorStyle;

    if (s.strokeColor) parts.push(`strokeColor=${s.strokeColor}`);
    if (s.strokeWidth) parts.push(`strokeWidth=${s.strokeWidth}`);
    if (s.endArrow) parts.push(`endArrow=${s.endArrow}`);

    return parts.join(';');
  }

  private static escapeXml(str: string): string {
    return str
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&apos;');
  }

  private static createEmptyPage(name: string): DiagramPage {
    return {
      id: 'page-' + Math.random().toString(36).substring(2, 9),
      name,
      elements: {},
      rootElementIds: [],
      layers: [{ id: 'layer-default', name: 'Main', visible: true, locked: false }],
      activeLayerId: 'layer-default',
      settings: {
        width: 1920,
        height: 1080,
        gridSize: 10,
        gridColor: '#e2e8f0',
        backgroundColor: '#ffffff',
        showGrid: true,
        showRulers: true,
        showGuides: true,
        pageVisible: true,
        pageFormat: 'A4',
        orientation: 'landscape',
        zoom: 1,
        viewOffset: { x: 50, y: 50 },
      },
    };
  }
}
