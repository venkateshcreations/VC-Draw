import { describe, it, expect, beforeEach } from 'vitest';
import { useDiagramStore } from '../src/state/diagramStore';
import { DrawioConverter } from '../src/import-export/drawioConverter';
import { MermaidParser, CsvParser } from '../src/import-export/mermaidParser';
import { ImageExporter } from '../src/import-export/imageExporter';
import { DiagramElement } from '../src/types/diagram';

describe('VC-Draw Comprehensive Test Suite', () => {
  beforeEach(() => {
    useDiagramStore.getState().newDocument('Test Diagram');
  });

  it('1. Adds shapes to the active page', () => {
    const store = useDiagramStore.getState();
    const newShape: DiagramElement = {
      id: 'rect-1',
      type: 'shape',
      shapeType: 'rectangle',
      label: 'Database Server',
      bounds: { x: 100, y: 100, width: 140, height: 70 },
      style: { fillColor: '#eff6ff', strokeColor: '#2563eb', strokeWidth: 2 },
      layerId: 'layer-default',
    };

    store.addElement(newShape);
    const page = useDiagramStore.getState().document.pages[0];
    expect(page.elements['rect-1']).toBeDefined();
    expect(page.elements['rect-1'].label).toBe('Database Server');
    expect(page.rootElementIds).toContain('rect-1');
  });

  it('2. Edits shape labels and bounds (move, resize)', () => {
    const store = useDiagramStore.getState();
    const shape: DiagramElement = {
      id: 'shape-edit',
      type: 'shape',
      shapeType: 'rounded',
      label: 'Initial',
      bounds: { x: 50, y: 50, width: 100, height: 50 },
      style: {},
      layerId: 'layer-default',
    };
    store.addElement(shape);

    // Edit label
    store.updateElement('shape-edit', { label: 'Updated Label' });
    let page = useDiagramStore.getState().document.pages[0];
    expect(page.elements['shape-edit'].label).toBe('Updated Label');

    // Move & Resize
    store.updateElement('shape-edit', { bounds: { x: 150, y: 200, width: 160, height: 80 } });
    page = useDiagramStore.getState().document.pages[0];
    expect(page.elements['shape-edit'].bounds.x).toBe(150);
    expect(page.elements['shape-edit'].bounds.width).toBe(160);
  });

  it('3. Creates and attaches connectors between shapes', () => {
    const store = useDiagramStore.getState();
    const s1: DiagramElement = { id: 's1', type: 'shape', label: 'Src', bounds: { x: 0, y: 0, width: 100, height: 50 }, style: {}, layerId: 'layer-default' };
    const s2: DiagramElement = { id: 's2', type: 'shape', label: 'Tgt', bounds: { x: 200, y: 0, width: 100, height: 50 }, style: {}, layerId: 'layer-default' };
    const conn: DiagramElement = {
      id: 'conn-1',
      type: 'connector',
      label: 'HTTPS',
      bounds: { x: 0, y: 0, width: 0, height: 0 },
      sourceId: 's1',
      targetId: 's2',
      style: { edgeStyle: 'orthogonal', strokeColor: '#10b981' },
      layerId: 'layer-default',
    };

    store.addElement(s1);
    store.addElement(s2);
    store.addElement(conn);

    const page = useDiagramStore.getState().document.pages[0];
    expect(page.elements['conn-1']).toBeDefined();
    expect(page.elements['conn-1'].sourceId).toBe('s1');
    expect(page.elements['conn-1'].targetId).toBe('s2');
  });

  it('4. Applies styles to selected elements', () => {
    const store = useDiagramStore.getState();
    const s1: DiagramElement = { id: 's1', type: 'shape', label: 'Box', bounds: { x: 0, y: 0, width: 100, height: 50 }, style: { fillColor: '#ffffff' }, layerId: 'layer-default' };
    store.addElement(s1);
    store.setSelectedIds(['s1']);

    store.updateSelectedStyle({ fillColor: '#fef08a', strokeWidth: 4, rounded: true });
    const el = useDiagramStore.getState().document.pages[0].elements['s1'];
    expect(el.style.fillColor).toBe('#fef08a');
    expect(el.style.strokeWidth).toBe(4);
    expect(el.style.rounded).toBe(true);
  });

  it('5. Grouping and ungrouping elements', () => {
    const store = useDiagramStore.getState();
    const s1: DiagramElement = { id: 's1', type: 'shape', label: 'A', bounds: { x: 10, y: 10, width: 40, height: 40 }, style: {}, layerId: 'layer-default' };
    const s2: DiagramElement = { id: 's2', type: 'shape', label: 'B', bounds: { x: 60, y: 60, width: 40, height: 40 }, style: {}, layerId: 'layer-default' };
    store.addElement(s1);
    store.addElement(s2);

    store.setSelectedIds(['s1', 's2']);
    store.groupSelected();

    let page = useDiagramStore.getState().document.pages[0];
    const groupId = useDiagramStore.getState().selectedIds[0];
    expect(groupId).toBeDefined();
    const groupEl = page.elements[groupId];
    expect(groupEl.type).toBe('group');
    expect(groupEl.childIds).toContain('s1');
    expect(groupEl.childIds).toContain('s2');

    // Ungroup
    store.setSelectedIds([groupId]);
    store.ungroupSelected();
    page = useDiagramStore.getState().document.pages[0];
    expect(page.elements[groupId]).toBeUndefined();
    expect(page.elements['s1'].parentId).toBeUndefined();
  });

  it('6. Multiple pages management', () => {
    const store = useDiagramStore.getState();
    expect(store.document.pages.length).toBe(1);

    store.addPage('Architecture View');
    expect(useDiagramStore.getState().document.pages.length).toBe(2);
    expect(useDiagramStore.getState().document.pages[1].name).toBe('Architecture View');

    store.duplicatePage(1);
    expect(useDiagramStore.getState().document.pages.length).toBe(3);

    store.deletePage(2);
    expect(useDiagramStore.getState().document.pages.length).toBe(2);
  });

  it('7. Layer management', () => {
    const store = useDiagramStore.getState();
    const page = store.document.pages[0];
    expect(page.layers.length).toBe(1);

    store.addLayer('Annotations');
    let updatedPage = useDiagramStore.getState().document.pages[0];
    expect(updatedPage.layers.length).toBe(2);
    const newLayerId = updatedPage.layers[1].id;

    store.toggleLayerVisibility(newLayerId);
    updatedPage = useDiagramStore.getState().document.pages[0];
    expect(updatedPage.layers[1].visible).toBe(false);

    store.toggleLayerLock(newLayerId);
    updatedPage = useDiagramStore.getState().document.pages[0];
    expect(updatedPage.layers[1].locked).toBe(true);
  });

  it('8. Undo and redo history', () => {
    const store = useDiagramStore.getState();
    const s1: DiagramElement = { id: 's1', type: 'shape', label: 'Version 1', bounds: { x: 0, y: 0, width: 50, height: 50 }, style: {}, layerId: 'layer-default' };
    store.addElement(s1);
    expect(useDiagramStore.getState().document.pages[0].elements['s1']).toBeDefined();

    store.takeSnapshot();
    store.updateElement('s1', { label: 'Version 2' });
    expect(useDiagramStore.getState().document.pages[0].elements['s1'].label).toBe('Version 2');

    store.undo();
    expect(useDiagramStore.getState().document.pages[0].elements['s1'].label).toBe('Version 1');

    store.redo();
    expect(useDiagramStore.getState().document.pages[0].elements['s1'].label).toBe('Version 2');
  });

  it('9. draw.io XML import and export compatibility', () => {
    const testDrawioXml = `<mxfile host="Electron" version="20.0.0">
  <diagram id="d1" name="Sample">
    <mxGraphModel dx="1000" dy="800">
      <root>
        <mxCell id="0" />
        <mxCell id="1" parent="0" />
        <mxCell id="2" value="Cloud Server" style="rounded=1;fillColor=#dbeafe;strokeColor=#1d4ed8;" vertex="1" parent="1">
          <mxGeometry x="120" y="80" width="140" height="60" as="geometry" />
        </mxCell>
        <mxCell id="3" value="Database" style="shape=cylinder;fillColor=#ecfdf5;" vertex="1" parent="1">
          <mxGeometry x="360" y="80" width="90" height="80" as="geometry" />
        </mxCell>
        <mxCell id="4" value="Connect" style="edgeStyle=orthogonalEdgeStyle;strokeColor=#2563eb;" edge="1" source="2" target="3" parent="1">
          <mxGeometry relative="1" as="geometry" />
        </mxCell>
      </root>
    </mxGraphModel>
  </diagram>
</mxfile>`;

    const doc = DrawioConverter.fromXml(testDrawioXml);
    expect(doc.pages.length).toBe(1);
    expect(doc.pages[0].elements['2']).toBeDefined();
    expect(doc.pages[0].elements['2'].label).toBe('Cloud Server');
    expect(doc.pages[0].elements['3'].shapeType).toBe('cylinder');
    expect(doc.pages[0].elements['4'].sourceId).toBe('2');
    expect(doc.pages[0].elements['4'].targetId).toBe('3');

    // Export back to XML
    const exportedXml = DrawioConverter.toXml(doc);
    expect(exportedXml).toContain('<mxfile host="VC-Draw"');
    expect(exportedXml).toContain('Cloud Server');
    expect(exportedXml).toContain('Database');
  });

  it('10. Mermaid diagram parser', () => {
    const mermaidText = `graph TD
      A[Client App] --> B{API Gateway}
      B -->|OK| C[Microservice]`;

    const doc = MermaidParser.parse(mermaidText);
    expect(doc.pages.length).toBe(1);
    const elements = doc.pages[0].elements;
    expect(elements['A']).toBeDefined();
    expect(elements['A'].label).toBe('Client App');
    expect(elements['B'].shapeType).toBe('diamond');
  });

  it('11. CSV diagram data parser', () => {
    const csv = `Id,Label,Shape,Source,Target
n1,Start Node,rounded,,
n2,Worker Node,rectangle,,
e1,Link,connector,n1,n2`;

    const doc = CsvParser.parse(csv);
    const elements = doc.pages[0].elements;
    expect(elements['n1'].shapeType).toBe('rounded');
    expect(elements['e1'].sourceId).toBe('n1');
    expect(elements['e1'].targetId).toBe('n2');
  });

  it('12. SVG vector generation', () => {
    const store = useDiagramStore.getState();
    const s1: DiagramElement = {
      id: 'box',
      type: 'shape',
      shapeType: 'rectangle',
      label: 'Vector Box',
      bounds: { x: 50, y: 50, width: 120, height: 60 },
      style: { fillColor: '#eff6ff', strokeColor: '#3b82f6' },
      layerId: 'layer-default',
    };
    store.addElement(s1);

    const svg = ImageExporter.pageToSvg(useDiagramStore.getState().document.pages[0]);
    expect(svg).toContain('<svg');
    expect(svg).toContain('Vector Box');
    expect(svg).toContain('fill="#eff6ff"');
    expect(svg).toContain('stroke="#3b82f6"');
  });

  it('13. Whiteboard freehand strokes export as SVG paths without shape rects', () => {
    const store = useDiagramStore.getState();
    const stroke: DiagramElement = {
      id: 'stroke-1',
      type: 'freehand',
      label: '',
      bounds: { x: 20, y: 30, width: 100, height: 50 },
      svgPath: 'M 20 30 Q 70 80 120 50 L 120 50',
      points: [
        { x: 20, y: 30 },
        { x: 70, y: 80 },
        { x: 120, y: 50 },
      ],
      style: { strokeColor: '#2563eb', strokeWidth: 4, opacity: 1 },
      layerId: 'layer-default',
    };
    store.addElement(stroke);

    const svg = ImageExporter.pageToSvg(useDiagramStore.getState().document.pages[0], {
      transparentBackground: true,
    });
    expect(svg).toContain('<path id="stroke-1"');
    expect(svg).toContain('stroke="#2563eb"');
    expect(svg).not.toContain('<rect');
  });
});
