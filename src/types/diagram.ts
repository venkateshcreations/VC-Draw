export interface DiagramPoint {
  x: number;
  y: number;
}

export interface DiagramSize {
  width: number;
  height: number;
}

export interface ShapeStyle {
  fillColor?: string;
  gradientColor?: string;
  gradientDirection?: 'north' | 'south' | 'east' | 'west';
  strokeColor?: string;
  strokeWidth?: number;
  strokePattern?: 'solid' | 'dashed' | 'dotted';
  opacity?: number;
  rounded?: boolean;
  cornerRadius?: number;
  shadow?: boolean;
  rotation?: number;
  flipH?: boolean;
  flipV?: boolean;
  fontSize?: number;
  fontFamily?: string;
  fontColor?: string;
  fontStyle?: {
    bold?: boolean;
    italic?: boolean;
    underline?: boolean;
    strikethrough?: boolean;
  };
  align?: 'left' | 'center' | 'right';
  verticalAlign?: 'top' | 'middle' | 'bottom';
  spacing?: number;
  wordWrap?: boolean;
  lineHeight?: number;
  aspectRatio?: boolean;
}

export interface ConnectorStyle extends ShapeStyle {
  edgeStyle?: 'straight' | 'orthogonal' | 'curved' | 'elbow' | 'entityRelation';
  startArrow?: 'none' | 'classic' | 'block' | 'open' | 'oval' | 'diamond' | 'crowFoot';
  endArrow?: 'none' | 'classic' | 'block' | 'open' | 'oval' | 'diamond' | 'crowFoot';
  startFill?: boolean;
  endFill?: boolean;
  curved?: boolean;
  orthogonal?: boolean;
  elbow?: 'horizontal' | 'vertical';
  routingPoints?: DiagramPoint[];
}

export interface DiagramElement {
  id: string;
  type: 'shape' | 'connector' | 'text' | 'group' | 'table' | 'swimlane' | 'freehand';
  shapeType?: string;
  label: string;
  bounds: {
    x: number;
    y: number;
    width: number;
    height: number;
  };
  style: ShapeStyle | ConnectorStyle;
  sourceId?: string;
  targetId?: string;
  sourcePoint?: DiagramPoint;
  targetPoint?: DiagramPoint;
  waypoints?: DiagramPoint[];
  points?: DiagramPoint[];
  svgPath?: string;
  layerId: string;
  parentId?: string;
  childIds?: string[];
  locked?: boolean;
  visible?: boolean;
  zIndex?: number;
  metadata?: Record<string, string>;
  tooltip?: string;
  hyperlink?: string;
  comments?: Array<{
    id: string;
    author: string;
    text: string;
    timestamp: number;
  }>;
  tags?: string[];
  customData?: any;
}

export interface DiagramLayer {
  id: string;
  name: string;
  visible: boolean;
  locked: boolean;
  color?: string;
}

export interface DiagramPage {
  id: string;
  name: string;
  elements: Record<string, DiagramElement>;
  rootElementIds: string[];
  layers: DiagramLayer[];
  activeLayerId: string;
  settings: {
    width: number;
    height: number;
    gridSize: number;
    gridColor: string;
    backgroundColor: string;
    showGrid: boolean;
    showRulers: boolean;
    showGuides: boolean;
    pageVisible: boolean;
    pageFormat: 'A4' | 'A3' | 'Letter' | 'Custom';
    orientation: 'portrait' | 'landscape';
    zoom: number;
    viewOffset: DiagramPoint;
  };
}

export interface VCDrawDocument {
  version: '1.0.0';
  id: string;
  name: string;
  createdAt: number;
  updatedAt: number;
  pages: DiagramPage[];
  activePageIndex: number;
  metadata?: {
    author?: string;
    title?: string;
    description?: string;
  };
}

export interface LibraryItem {
  id: string;
  name: string;
  category: string;
  iconSvg?: string;
  shapeType: string;
  defaultWidth: number;
  defaultHeight: number;
  defaultLabel?: string;
  defaultStyle?: ShapeStyle;
  svgPreview?: string;
  tags: string[];
}

export interface ShapeLibrary {
  id: string;
  name: string;
  iconName: string;
  items: LibraryItem[];
  enabled: boolean;
}
