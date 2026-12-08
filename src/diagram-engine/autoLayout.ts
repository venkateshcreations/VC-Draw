import { DiagramElement } from '../types/diagram';

export type AutoLayoutType = 'horizontal' | 'vertical' | 'grid' | 'radial';

export interface ElementPositionUpdate {
  id: string;
  updates: {
    bounds: {
      x: number;
      y: number;
      width: number;
      height: number;
    };
  };
}

export class AutoLayoutEngine {
  /**
   * Applies one of the auto-layout algorithms to the provided diagram elements.
   * Returns array of element position updates.
   */
  public static layout(
    elements: Record<string, DiagramElement>,
    type: AutoLayoutType
  ): ElementPositionUpdate[] {
    const shapes = Object.values(elements).filter((el) => el.type !== 'connector' && !el.locked);
    if (shapes.length <= 1) return [];

    const connectors = Object.values(elements).filter((el) => el.type === 'connector');

    // Build adjacency list & in-degree map
    const outgoing: Record<string, string[]> = {};
    const inDegree: Record<string, number> = {};
    shapes.forEach((s) => {
      outgoing[s.id] = [];
      inDegree[s.id] = 0;
    });

    connectors.forEach((c) => {
      if (c.sourceId && c.targetId && outgoing[c.sourceId] && inDegree[c.targetId] !== undefined) {
        outgoing[c.sourceId].push(c.targetId);
        inDegree[c.targetId]++;
      }
    });

    switch (type) {
      case 'horizontal':
        return this.layoutHierarchy(shapes, outgoing, inDegree, 'horizontal');
      case 'vertical':
        return this.layoutHierarchy(shapes, outgoing, inDegree, 'vertical');
      case 'grid':
        return this.layoutGrid(shapes);
      case 'radial':
        return this.layoutRadial(shapes, outgoing, inDegree);
      default:
        return [];
    }
  }

  /**
   * Hierarchical Sugiyama-style rank layout (Horizontal or Vertical)
   */
  private static layoutHierarchy(
    shapes: DiagramElement[],
    outgoing: Record<string, string[]>,
    inDegree: Record<string, number>,
    direction: 'horizontal' | 'vertical'
  ): ElementPositionUpdate[] {
    // 1. Assign ranks (layers) using BFS/longest path
    const rankMap: Record<string, number> = {};
    const roots = shapes.filter((s) => inDegree[s.id] === 0);

    // If cycle or no explicit root, pick first shape
    if (roots.length === 0 && shapes.length > 0) {
      roots.push(shapes[0]);
    }

    const queue: Array<{ id: string; rank: number }> = roots.map((r) => ({ id: r.id, rank: 0 }));
    const visited = new Set<string>();

    while (queue.length > 0) {
      const { id, rank } = queue.shift()!;
      if (visited.has(id)) {
        if (rank > (rankMap[id] || 0)) rankMap[id] = rank;
        continue;
      }
      visited.add(id);
      rankMap[id] = Math.max(rankMap[id] || 0, rank);

      (outgoing[id] || []).forEach((nextId) => {
        queue.push({ id: nextId, rank: rank + 1 });
      });
    }

    // Assign any unvisited disconnected shapes to rank 0 or 1
    shapes.forEach((s) => {
      if (rankMap[s.id] === undefined) {
        rankMap[s.id] = 0;
      }
    });

    // 2. Group shapes by rank
    const ranks: Record<number, DiagramElement[]> = {};
    shapes.forEach((s) => {
      const r = rankMap[s.id] || 0;
      if (!ranks[r]) ranks[r] = [];
      ranks[r].push(s);
    });

    const sortedRankKeys = Object.keys(ranks)
      .map(Number)
      .sort((a, b) => a - b);

    // 3. Compute coordinates
    const startX = 100;
    const startY = 100;
    const horizontalGap = 180;
    const verticalGap = 70;

    const updates: ElementPositionUpdate[] = [];

    if (direction === 'horizontal') {
      let currentX = startX;

      sortedRankKeys.forEach((rankKey) => {
        const column = ranks[rankKey];
        const maxColWidth = Math.max(...column.map((s) => s.bounds.width));
        const totalHeight = column.reduce((sum, s) => sum + s.bounds.height + verticalGap, -verticalGap);
        let currentY = Math.max(startY, startY + 200 - totalHeight / 2);

        column.forEach((shape) => {
          updates.push({
            id: shape.id,
            updates: {
              bounds: {
                ...shape.bounds,
                x: currentX,
                y: Math.round(currentY),
              },
            },
          });
          currentY += shape.bounds.height + verticalGap;
        });

        currentX += maxColWidth + horizontalGap;
      });
    } else {
      // Vertical Flow (Top-to-Bottom)
      let currentY = startY;

      sortedRankKeys.forEach((rankKey) => {
        const row = ranks[rankKey];
        const maxRowHeight = Math.max(...row.map((s) => s.bounds.height));
        const totalWidth = row.reduce((sum, s) => sum + s.bounds.width + horizontalGap, -horizontalGap);
        let currentX = Math.max(startX, startX + 300 - totalWidth / 2);

        row.forEach((shape) => {
          updates.push({
            id: shape.id,
            updates: {
              bounds: {
                ...shape.bounds,
                x: Math.round(currentX),
                y: currentY,
              },
            },
          });
          currentX += shape.bounds.width + horizontalGap;
        });

        currentY += maxRowHeight + verticalGap * 1.5;
      });
    }

    return updates;
  }

  /**
   * Grid Tidy-Up Layout
   */
  private static layoutGrid(shapes: DiagramElement[]): ElementPositionUpdate[] {
    const count = shapes.length;
    const cols = Math.ceil(Math.sqrt(count));
    const startX = 100;
    const startY = 100;
    const cellW = 180;
    const cellH = 120;

    return shapes.map((shape, index) => {
      const col = index % cols;
      const row = Math.floor(index / cols);

      const x = startX + col * cellW + (cellW - shape.bounds.width) / 2;
      const y = startY + row * cellH + (cellH - shape.bounds.height) / 2;

      return {
        id: shape.id,
        updates: {
          bounds: {
            ...shape.bounds,
            x: Math.round(x),
            y: Math.round(y),
          },
        },
      };
    });
  }

  /**
   * Radial / Circular Layout
   */
  private static layoutRadial(
    shapes: DiagramElement[],
    outgoing: Record<string, string[]>,
    inDegree: Record<string, number>
  ): ElementPositionUpdate[] {
    // Find node with highest degree as center
    let centerShape = shapes[0];
    let maxDegree = -1;

    shapes.forEach((s) => {
      const deg = (outgoing[s.id]?.length || 0) + (inDegree[s.id] || 0);
      if (deg > maxDegree) {
        maxDegree = deg;
        centerShape = s;
      }
    });

    const otherShapes = shapes.filter((s) => s.id !== centerShape.id);
    const centerX = 500;
    const centerY = 400;
    const radius = Math.max(220, otherShapes.length * 40);

    const updates: ElementPositionUpdate[] = [];

    // Place center shape
    updates.push({
      id: centerShape.id,
      updates: {
        bounds: {
          ...centerShape.bounds,
          x: Math.round(centerX - centerShape.bounds.width / 2),
          y: Math.round(centerY - centerShape.bounds.height / 2),
        },
      },
    });

    // Place other shapes in a circle
    const angleStep = (2 * Math.PI) / otherShapes.length;
    otherShapes.forEach((shape, index) => {
      const angle = index * angleStep - Math.PI / 2;
      const x = centerX + radius * Math.cos(angle) - shape.bounds.width / 2;
      const y = centerY + radius * Math.sin(angle) - shape.bounds.height / 2;

      updates.push({
        id: shape.id,
        updates: {
          bounds: {
            ...shape.bounds,
            x: Math.round(x),
            y: Math.round(y),
          },
        },
      });
    });

    return updates;
  }
}
