export enum DuctType {
  STRAIGHT = 'Straight',
  ELBOW = 'Elbow',
  REDUCER = 'Reducer',
  OFFSET = 'Offset',
  JUNCTION = 'Junction', // Fig 5.9
  PANTS = 'Pants',       // Fig 5.10 (Y-Piece)
}

export interface DuctDimensions {
  a: number; // Width (mm)
  b: number; // Height (mm)
  l: number; // Length (mm)
  a2?: number; // Width 2 (Output width, or Branch width)
  b2?: number; // Height 2 (Output height)
  radius?: number; // Bend radius (Inner radius for primary bend)
  radius2?: number; // Bend radius for secondary bend (Pants)
  thickness: number; // Material thickness
  offsetX?: number; // Shift in X (for offsets)
  offsetY?: number; // Shift in Y (for offsets)
  straight1?: number; // Straight extension at start
  straight2?: number; // Straight extension at end (or Branch 1)
  straight3?: number; // Straight extension for Branch 2 (Pants)
}

// Default values for different types to prevent NaN errors
export const DEFAULT_PARAMS: Record<DuctType, DuctDimensions> = {
  [DuctType.STRAIGHT]: { a: 500, b: 300, l: 1000, thickness: 2 },
  [DuctType.ELBOW]: { a: 500, b: 300, l: 0, radius: 300, thickness: 2 },
  [DuctType.REDUCER]: { a: 500, b: 400, l: 600, a2: 300, b2: 200, offsetX: 0, offsetY: 100, straight1: 50, straight2: 50, thickness: 2 },
  [DuctType.OFFSET]: { a: 400, b: 300, l: 1000, a2: 400, b2: 300, offsetX: 200, offsetY: 0, straight1: 180, straight2: 300, thickness: 2 },
  [DuctType.JUNCTION]: { a: 600, b: 300, l: 800, a2: 300, radius: 300, straight1: 50, straight2: 50, thickness: 2 },
  [DuctType.PANTS]: { a: 800, b: 300, l: 0, a2: 400, radius: 300, radius2: 300, straight1: 50, straight2: 50, straight3: 50, thickness: 2 },
};
