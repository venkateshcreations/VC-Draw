import { VCDrawDocument, DiagramElement } from '../types/diagram';

export class MermaidParser {
  /**
   * Parse simple Mermaid flowchart text (graph TD / LR, etc.)
   */
  public static parse(text: string): VCDrawDocument {
    const lines = text.split('\n').map((l) => l.trim()).filter((l) => l && !l.startsWith('%%'));
    const elements: Record<string, DiagramElement> = {};
    const rootElementIds: string[] = [];
    const layerId = 'layer-default';

    let currentY = 60;
    const nodeMap: Map<string, string> = new Map();

    const getOrCreateNode = (nodeRaw: string): string => {
      // Format examples: A[Label], B(Label), C{Condition}, D
      let id = nodeRaw.trim();
      let label = id;
      let shapeType = 'rectangle';

      const matchRect = nodeRaw.match(/^([a-zA-Z0-9_-]+)\[(.*)\]$/);
      const matchRound = nodeRaw.match(/^([a-zA-Z0-9_-]+)\((.*)\)$/);
      const matchDiamond = nodeRaw.match(/^([a-zA-Z0-9_-]+)\{(.*)\}$/);
      const matchCircle = nodeRaw.match(/^([a-zA-Z0-9_-]+)\(\((.*)\)\)$/);

      if (matchRect) {
        id = matchRect[1];
        label = matchRect[2];
        shapeType = 'rectangle';
      } else if (matchDiamond) {
        id = matchDiamond[1];
        label = matchDiamond[2];
        shapeType = 'diamond';
      } else if (matchCircle) {
        id = matchCircle[1];
        label = matchCircle[2];
        shapeType = 'circle';
      } else if (matchRound) {
        id = matchRound[1];
        label = matchRound[2];
        shapeType = 'rounded';
      }

      if (!elements[id]) {
        elements[id] = {
          id,
          type: 'shape',
          shapeType,
          label,
          bounds: {
            x: 200 + (rootElementIds.length % 3) * 180,
            y: currentY,
            width: shapeType === 'circle' ? 80 : 130,
            height: shapeType === 'diamond' ? 80 : 60,
          },
          style: {
            fillColor: '#eff6ff',
            strokeColor: '#3b82f6',
            strokeWidth: 2,
            rounded: shapeType === 'rounded',
          },
          layerId,
        };
        rootElementIds.push(id);
        currentY += 40;
      }

      return id;
    };

    for (const line of lines) {
      if (line.startsWith('graph ') || line.startsWith('flowchart ')) continue;

      // Check for edge: A --> B, A --- B, A -->|label| B
      const edgeMatch = line.match(/(.+?)\s*(?:-->|---|-->\|([^|]+)\|)\s*(.+)/);
      if (edgeMatch) {
        const srcRaw = edgeMatch[1];
        const edgeLabel = edgeMatch[2] || '';
        const tgtRaw = edgeMatch[3];

        const srcId = getOrCreateNode(srcRaw);
        const tgtId = getOrCreateNode(tgtRaw);

        const edgeId = 'edge-' + Math.random().toString(36).substring(2, 9);
        elements[edgeId] = {
          id: edgeId,
          type: 'connector',
          label: edgeLabel,
          bounds: { x: 0, y: 0, width: 0, height: 0 },
          sourceId: srcId,
          targetId: tgtId,
          style: { strokeColor: '#3b82f6', strokeWidth: 2, edgeStyle: 'orthogonal' },
          layerId,
        };
        rootElementIds.push(edgeId);
      } else {
        // Standalone node
        getOrCreateNode(line);
      }
    }

    const now = Date.now();
    return {
      version: '1.0.0',
      id: 'doc-' + Math.random().toString(36).substring(2, 9),
      name: 'Imported Mermaid Diagram',
      createdAt: now,
      updatedAt: now,
      pages: [
        {
          id: 'page-1',
          name: 'Mermaid Diagram',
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
        },
      ],
      activePageIndex: 0,
    };
  }
}

export class CsvParser {
  /**
   * Parse CSV table into diagram
   * Expected format: Id,Label,Shape,Source,Target
   */
  public static parse(csvText: string): VCDrawDocument {
    const lines = csvText.split('\n').map((l) => l.trim()).filter(Boolean);
    if (lines.length < 2) throw new Error('CSV must have header and at least one data row.');

    const headers = lines[0].split(',').map((h) => h.trim().toLowerCase());
    const idIdx = headers.indexOf('id');
    const labelIdx = headers.indexOf('label');
    const shapeIdx = headers.indexOf('shape');
    const srcIdx = headers.indexOf('source');
    const tgtIdx = headers.indexOf('target');

    const elements: Record<string, DiagramElement> = {};
    const rootElementIds: string[] = [];
    const layerId = 'layer-default';
    let rowY = 80;

    for (let i = 1; i < lines.length; i++) {
      const cols = lines[i].split(',').map((c) => c.trim());
      const id = idIdx >= 0 && cols[idIdx] ? cols[idIdx] : 'elem-' + i;
      const label = labelIdx >= 0 && cols[labelIdx] ? cols[labelIdx] : `Item ${i}`;
      const shapeType = shapeIdx >= 0 && cols[shapeIdx] ? cols[shapeIdx] : 'rectangle';
      const source = srcIdx >= 0 ? cols[srcIdx] : undefined;
      const target = tgtIdx >= 0 ? cols[tgtIdx] : undefined;

      if (source && target) {
        // Connector
        elements[id] = {
          id,
          type: 'connector',
          label,
          bounds: { x: 0, y: 0, width: 0, height: 0 },
          sourceId: source,
          targetId: target,
          style: { strokeColor: '#3b82f6', strokeWidth: 2, edgeStyle: 'orthogonal' },
          layerId,
        };
      } else {
        // Shape
        elements[id] = {
          id,
          type: 'shape',
          shapeType,
          label,
          bounds: { x: 120 + ((i - 1) % 4) * 160, y: rowY, width: 120, height: 60 },
          style: { fillColor: '#eff6ff', strokeColor: '#3b82f6', strokeWidth: 2 },
          layerId,
        };
        if (i % 4 === 0) rowY += 100;
      }
      rootElementIds.push(id);
    }

    const now = Date.now();
    return {
      version: '1.0.0',
      id: 'doc-' + Math.random().toString(36).substring(2, 9),
      name: 'Imported CSV Diagram',
      createdAt: now,
      updatedAt: now,
      pages: [
        {
          id: 'page-1',
          name: 'CSV Diagram',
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
        },
      ],
      activePageIndex: 0,
    };
  }
}
