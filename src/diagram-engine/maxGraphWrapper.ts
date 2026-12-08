import {
  Graph,
  RubberBandHandler,
  ConnectionHandler,
  Cell,
  Geometry,
  Point,
  constants,
  CellMarker,
  HierarchicalLayout,
  CompactTreeLayout,
  CircleLayout,
  FastOrganicLayout,
  RadialTreeLayout,
} from '@maxgraph/core';
import { DiagramElement, ShapeStyle, ConnectorStyle } from '../types/diagram';

export class MaxGraphWrapper {
  public graph: Graph;
  private container: HTMLElement;
  private cellMap: Map<string, Cell> = new Map(); // elementId -> Cell
  private reverseCellMap: Map<string, string> = new Map(); // cell.id -> elementId
  private onSelectionChange?: (selectedIds: string[]) => void;
  private onElementChange?: (element: Partial<DiagramElement> & { id: string }) => void;
  private onEdgeConnected?: (sourceId: string, targetId: string, edgeId: string) => void;
  private isUpdatingFromStore = false;

  constructor(container: HTMLElement) {
    this.container = container;

    // Initialize maxGraph Graph
    this.graph = new Graph(container);

    this.configureGraph();
    this.setupEventListeners();
  }

  private configureGraph() {
    const graph = this.graph;

    // Core interactive features
    graph.setConnectable(true);
    graph.setCellsMovable(true);
    graph.setCellsResizable(true);
    (graph as any).setCellsRotatable?.(true);
    graph.setCellsEditable(true);
    graph.setCellsDeletable(true);
    graph.setCellsCloneable(true);
    graph.setCellsDisconnectable(true);
    graph.setDropEnabled(true);
    graph.setSplitEnabled(false);
    graph.setAllowDanglingEdges(false);

    // Grid and snap
    graph.setGridEnabled(true);
    graph.setGridSize(10);

    // Guides
    if ((graph as any).graphHandler) {
      (graph as any).graphHandler.guidesEnabled = true;
    }

    // Enable rubberband selection (drag select)
    new RubberBandHandler(graph);

    // Enable connection handler
    const connectionHandler = graph.getPlugin('ConnectionHandler') as ConnectionHandler;
    if (connectionHandler) {
      connectionHandler.setEnabled(true);
      connectionHandler.createEdgeState = () => {
        const edge = (graph as any).createEdge(null, null, '', null, null);
        return graph.view.getState(edge);
      };
    }

    // Default Vertex Style
    const defaultVertexStyle = graph.getStylesheet().getDefaultVertexStyle();
    defaultVertexStyle.fillColor = '#ffffff';
    defaultVertexStyle.strokeColor = '#3b82f6';
    defaultVertexStyle.strokeWidth = 2;
    defaultVertexStyle.fontColor = '#1e293b';
    defaultVertexStyle.fontFamily = 'Inter, system-ui, sans-serif';
    defaultVertexStyle.fontSize = 13;
    defaultVertexStyle.rounded = true;

    // Default Edge Style
    const defaultEdgeStyle = graph.getStylesheet().getDefaultEdgeStyle();
    defaultEdgeStyle.strokeColor = '#3b82f6';
    defaultEdgeStyle.strokeWidth = 2;
    defaultEdgeStyle.edgeStyle = constants.EDGESTYLE.ORTHOGONAL;
    defaultEdgeStyle.rounded = true;
    defaultEdgeStyle.endArrow = constants.ARROW.CLASSIC;
    defaultEdgeStyle.endFill = true;

    this.registerCustomStyles();
  }

  private registerCustomStyles() {
    const stylesheet = this.graph.getStylesheet();

    // Flowchart / General Shapes
    const shapes = [
      { name: 'rectangle', shape: constants.SHAPE.RECTANGLE },
      { name: 'rounded', shape: constants.SHAPE.RECTANGLE, rounded: true, arcSize: 15 },
      { name: 'ellipse', shape: constants.SHAPE.ELLIPSE },
      { name: 'circle', shape: constants.SHAPE.DOUBLE_ELLIPSE },
      { name: 'rhombus', shape: constants.SHAPE.RHOMBUS },
      { name: 'diamond', shape: constants.SHAPE.RHOMBUS },
      { name: 'triangle', shape: constants.SHAPE.TRIANGLE },
      { name: 'hexagon', shape: constants.SHAPE.HEXAGON },
      { name: 'cylinder', shape: constants.SHAPE.CYLINDER },
      { name: 'cloud', shape: constants.SHAPE.CLOUD },
      { name: 'actor', shape: constants.SHAPE.ACTOR },
      { name: 'swimlane', shape: constants.SHAPE.SWIMLANE },
    ];

    for (const s of shapes) {
      const style: Record<string, any> = {
        shape: s.shape,
        fillColor: '#ffffff',
        strokeColor: '#3b82f6',
        strokeWidth: 2,
        fontColor: '#1e293b',
        fontFamily: 'Inter, system-ui, sans-serif',
        fontSize: 13,
      };
      if (s.rounded) style.rounded = true;
      if (s.arcSize) style.arcSize = s.arcSize;
      stylesheet.putCellStyle(s.name, style);
    }

    // Connectors
    stylesheet.putCellStyle('straightConnector', {
      edgeStyle: 'none',
      strokeColor: '#3b82f6',
      strokeWidth: 2,
      endArrow: constants.ARROW.CLASSIC,
    });
    stylesheet.putCellStyle('orthogonalConnector', {
      edgeStyle: constants.EDGESTYLE.ORTHOGONAL,
      strokeColor: '#3b82f6',
      strokeWidth: 2,
      rounded: true,
      endArrow: constants.ARROW.CLASSIC,
    });
    stylesheet.putCellStyle('curvedConnector', {
      edgeStyle: 'none',
      curved: true,
      strokeColor: '#3b82f6',
      strokeWidth: 2,
      endArrow: constants.ARROW.CLASSIC,
    });
    stylesheet.putCellStyle('elbowConnector', {
      edgeStyle: constants.EDGESTYLE.ELBOW,
      strokeColor: '#3b82f6',
      strokeWidth: 2,
      endArrow: constants.ARROW.CLASSIC,
    });
    stylesheet.putCellStyle('entityRelationConnector', {
      edgeStyle: constants.EDGESTYLE.ENTITY_RELATION,
      strokeColor: '#3b82f6',
      strokeWidth: 2,
      endArrow: constants.ARROW.CLASSIC,
    });
  }

  private setupEventListeners() {
    const graph = this.graph;

    // Selection listener
    graph.getSelectionModel().addListener('change', () => {
      if (this.isUpdatingFromStore) return;
      const selectedCells = graph.getSelectionCells();
      const ids: string[] = [];
      for (const cell of selectedCells) {
        if (cell.id) {
          const id = this.reverseCellMap.get(cell.id);
          if (id) ids.push(id);
        }
      }
      this.onSelectionChange?.(ids);
    });

    // Cell moved / resized / edited
    graph.addListener('cellsMoved', (_sender: any, evt: any) => {
      if (this.isUpdatingFromStore) return;
      const cells = evt.getProperty('cells');
      if (!cells) return;
      for (const cell of cells) {
        this.notifyCellChange(cell);
      }
    });

    graph.addListener('cellsResized', (_sender: any, evt: any) => {
      if (this.isUpdatingFromStore) return;
      const cells = evt.getProperty('cells');
      if (!cells) return;
      for (const cell of cells) {
        this.notifyCellChange(cell);
      }
    });

    graph.addListener('labelChanged', (_sender: any, evt: any) => {
      if (this.isUpdatingFromStore) return;
      const cell = evt.getProperty('cell');
      if (cell) {
        this.notifyCellChange(cell);
      }
    });

    // Edge connected
    graph.addListener('connectCell', (_sender: any, evt: any) => {
      if (this.isUpdatingFromStore) return;
      const edge = evt.getProperty('edge');
      const source = evt.getProperty('source');
      const target = evt.getProperty('target');
      if (edge && source && target) {
        const edgeId = (edge.id && this.reverseCellMap.get(edge.id)) || edge.id || '';
        const sourceId = source.id ? this.reverseCellMap.get(source.id) : undefined;
        const targetId = target.id ? this.reverseCellMap.get(target.id) : undefined;
        if (sourceId && targetId) {
          this.onEdgeConnected?.(sourceId, targetId, edgeId);
        }
      }
    });
  }

  private notifyCellChange(cell: Cell) {
    if (!cell.id) return;
    const elementId = this.reverseCellMap.get(cell.id);
    if (!elementId) return;

    const geo = cell.getGeometry();
    if (!geo) return;

    if (cell.isVertex()) {
      this.onElementChange?.({
        id: elementId,
        label: cell.getValue() || '',
        bounds: {
          x: geo.x,
          y: geo.y,
          width: geo.width,
          height: geo.height,
        },
      });
    } else if (cell.isEdge()) {
      const sourceCell = cell.getTerminal(true);
      const targetCell = cell.getTerminal(false);
      this.onElementChange?.({
        id: elementId,
        label: cell.getValue() || '',
        sourceId: sourceCell?.id ? this.reverseCellMap.get(sourceCell.id) : undefined,
        targetId: targetCell?.id ? this.reverseCellMap.get(targetCell.id) : undefined,
      });
    }
  }

  public setCallbacks(callbacks: {
    onSelectionChange?: (selectedIds: string[]) => void;
    onElementChange?: (element: Partial<DiagramElement> & { id: string }) => void;
    onEdgeConnected?: (sourceId: string, targetId: string, edgeId: string) => void;
  }) {
    this.onSelectionChange = callbacks.onSelectionChange;
    this.onElementChange = callbacks.onElementChange;
    this.onEdgeConnected = callbacks.onEdgeConnected;
  }

  public syncFromElements(elements: Record<string, DiagramElement>, selectedIds: string[] = []) {
    this.isUpdatingFromStore = true;
    const graph = this.graph;
    const parent = graph.getDefaultParent();

    graph.batchUpdate(() => {
      // Step 1: Remove cells that no longer exist
      const currentElementIds = new Set(Object.keys(elements));
      for (const [id, cell] of this.cellMap.entries()) {
        if (!currentElementIds.has(id)) {
          graph.removeCells([cell]);
          if (cell.id) this.reverseCellMap.delete(cell.id);
          this.cellMap.delete(id);
        }
      }

      // Step 2: Add or update vertices first
      for (const el of Object.values(elements)) {
        if (el.type === 'connector') continue; // connect in step 3

        let cell = this.cellMap.get(el.id);
        const styleString = this.buildStyleString(el);

        if (!cell) {
          cell = (graph as any).insertVertex(
            parent,
            null,
            el.label,
            el.bounds.x,
            el.bounds.y,
            el.bounds.width,
            el.bounds.height,
            styleString
          );
          if (cell) {
            this.cellMap.set(el.id, cell);
            if (cell.id) this.reverseCellMap.set(cell.id, el.id);
          }
        } else {
          // Update geometry if needed
          const geo = cell.getGeometry();
          if (
            !geo ||
            geo.x !== el.bounds.x ||
            geo.y !== el.bounds.y ||
            geo.width !== el.bounds.width ||
            geo.height !== el.bounds.height
          ) {
            const newGeo = new Geometry(el.bounds.x, el.bounds.y, el.bounds.width, el.bounds.height);
            cell.setGeometry(newGeo);
          }
          if (cell.getValue() !== el.label) {
            cell.setValue(el.label);
          }
          (cell as any).setStyle(styleString);
        }
      }

      // Step 3: Add or update connectors/edges
      for (const el of Object.values(elements)) {
        if (el.type !== 'connector') continue;

        let cell = this.cellMap.get(el.id);
        const sourceCell = el.sourceId ? this.cellMap.get(el.sourceId) : null;
        const targetCell = el.targetId ? this.cellMap.get(el.targetId) : null;
        const styleString = this.buildEdgeStyleString(el);

        if (!cell) {
          cell = (graph as any).insertEdge(
            parent,
            null,
            el.label || '',
            sourceCell || null,
            targetCell || null,
            styleString
          );
          if (cell) {
            this.cellMap.set(el.id, cell);
            if (cell.id) this.reverseCellMap.set(cell.id, el.id);
          }
        } else {
          cell.setTerminal(sourceCell || null, true);
          cell.setTerminal(targetCell || null, false);
          if (cell.getValue() !== el.label) {
            cell.setValue(el.label);
          }
          (cell as any).setStyle(styleString);
        }
      }

      // Step 4: Update selection in graph
      const cellsToSelect: Cell[] = [];
      for (const id of selectedIds) {
        const cell = this.cellMap.get(id);
        if (cell) cellsToSelect.push(cell);
      }
      graph.setSelectionCells(cellsToSelect);
    });

    this.isUpdatingFromStore = false;
  }

  private buildStyleString(el: DiagramElement): string {
    const parts: string[] = [];
    const shape = el.shapeType || 'rectangle';
    parts.push(`shape=${this.getShapeConst(shape)}`);

    const s = el.style || {};
    if (s.fillColor) parts.push(`fillColor=${s.fillColor}`);
    if (s.gradientColor) {
      parts.push(`gradientColor=${s.gradientColor}`);
      if (s.gradientDirection) parts.push(`gradientDirection=${s.gradientDirection}`);
    }
    if (s.strokeColor) parts.push(`strokeColor=${s.strokeColor}`);
    if (s.strokeWidth !== undefined) parts.push(`strokeWidth=${s.strokeWidth}`);
    if (s.strokePattern === 'dashed') parts.push('dashed=1');
    if (s.opacity !== undefined) parts.push(`opacity=${Math.round(s.opacity * 100)}`);
    if (s.rounded) parts.push('rounded=1');
    if (s.shadow) parts.push('shadow=1');
    if (s.rotation) parts.push(`rotation=${s.rotation}`);
    if (s.flipH) parts.push('flipH=1');
    if (s.flipV) parts.push('flipV=1');
    if (s.fontSize) parts.push(`fontSize=${s.fontSize}`);
    if (s.fontFamily) parts.push(`fontFamily=${s.fontFamily}`);
    if (s.fontColor) parts.push(`fontColor=${s.fontColor}`);
    if (s.fontStyle?.bold) parts.push('fontStyle=1');
    if (s.fontStyle?.italic) parts.push('fontStyle=2');
    if (s.align) parts.push(`align=${s.align}`);
    if (s.verticalAlign) parts.push(`verticalAlign=${s.verticalAlign}`);

    return parts.join(';');
  }

  private buildEdgeStyleString(el: DiagramElement): string {
    const parts: string[] = [];
    const s = (el.style || {}) as ConnectorStyle;

    if (s.edgeStyle === 'orthogonal') {
      parts.push(`edgeStyle=${constants.EDGESTYLE.ORTHOGONAL}`);
      parts.push('rounded=1');
    } else if (s.edgeStyle === 'elbow') {
      parts.push(`edgeStyle=${constants.EDGESTYLE.ELBOW}`);
    } else if (s.edgeStyle === 'entityRelation') {
      parts.push(`edgeStyle=${constants.EDGESTYLE.ENTITY_RELATION}`);
    } else if (s.curved) {
      parts.push('curved=1');
    } else {
      parts.push('edgeStyle=none');
    }

    if (s.strokeColor) parts.push(`strokeColor=${s.strokeColor}`);
    if (s.strokeWidth !== undefined) parts.push(`strokeWidth=${s.strokeWidth}`);
    if (s.strokePattern === 'dashed') parts.push('dashed=1');
    if (s.startArrow) parts.push(`startArrow=${this.getArrowConst(s.startArrow)}`);
    if (s.endArrow) parts.push(`endArrow=${this.getArrowConst(s.endArrow)}`);
    if (s.endFill !== undefined) parts.push(`endFill=${s.endFill ? 1 : 0}`);

    return parts.join(';');
  }

  private getShapeConst(shapeType: string): string {
    switch (shapeType) {
      case 'ellipse':
      case 'circle':
        return constants.SHAPE.ELLIPSE;
      case 'diamond':
      case 'rhombus':
        return constants.SHAPE.RHOMBUS;
      case 'triangle':
        return constants.SHAPE.TRIANGLE;
      case 'hexagon':
        return constants.SHAPE.HEXAGON;
      case 'cylinder':
      case 'database':
        return constants.SHAPE.CYLINDER;
      case 'cloud':
        return constants.SHAPE.CLOUD;
      case 'actor':
        return constants.SHAPE.ACTOR;
      case 'swimlane':
        return constants.SHAPE.SWIMLANE;
      default:
        return constants.SHAPE.RECTANGLE;
    }
  }

  private getArrowConst(arrowType: string): string {
    switch (arrowType) {
      case 'block':
        return constants.ARROW.BLOCK;
      case 'open':
        return constants.ARROW.OPEN;
      case 'oval':
        return constants.ARROW.OVAL;
      case 'diamond':
        return constants.ARROW.DIAMOND;
      case 'classic':
      default:
        return constants.ARROW.CLASSIC;
    }
  }

  // Layouts
  public applyLayout(type: 'hierarchical' | 'tree' | 'circle' | 'organic' | 'radial') {
    const graph = this.graph;
    const parent = graph.getDefaultParent();

    graph.batchUpdate(() => {
      switch (type) {
        case 'hierarchical': {
          const layout = new HierarchicalLayout(graph);
          layout.execute(parent);
          break;
        }
        case 'tree': {
          const layout = new CompactTreeLayout(graph);
          layout.execute(parent);
          break;
        }
        case 'circle': {
          const layout = new CircleLayout(graph);
          layout.execute(parent);
          break;
        }
        case 'organic': {
          const layout = new FastOrganicLayout(graph);
          layout.execute(parent);
          break;
        }
        case 'radial': {
          const layout = new RadialTreeLayout(graph);
          layout.execute(parent);
          break;
        }
      }

      // Notify all changed positions back to store
      for (const [id, cell] of this.cellMap.entries()) {
        const geo = cell.getGeometry();
        if (geo && cell.isVertex()) {
          this.onElementChange?.({
            id,
            bounds: {
              x: geo.x,
              y: geo.y,
              width: geo.width,
              height: geo.height,
            },
          });
        }
      }
    });
  }

  public zoom(scale: number) {
    this.graph.zoomTo(scale);
  }

  public zoomIn() {
    this.graph.zoomIn();
  }

  public zoomOut() {
    this.graph.zoomOut();
  }

  public zoomActual() {
    this.graph.zoomActual();
  }

  public fit() {
    this.graph.fit();
  }

  public destroy() {
    this.graph.destroy();
  }
}
