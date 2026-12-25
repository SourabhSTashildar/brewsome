// Where each photo goes when a card has more than one. Shares of the picture area: x, y, width, height.
export type Cell = [x: number, y: number, w: number, h: number]
const T = 1 / 3
export const MOST = 4
export const GRIDS: Record<number, { name: string; cells: Cell[] }[]> = {
  2: [
    { name: 'Side by side', cells: [[0, 0, 0.5, 1], [0.5, 0, 0.5, 1]] },
    { name: 'One above the other', cells: [[0, 0, 1, 0.5], [0, 0.5, 1, 0.5]] },
    { name: 'One wide, one narrow', cells: [[0, 0, 0.64, 1], [0.64, 0, 0.36, 1]] },
  ],
  3: [
    { name: 'One big, two beside it', cells: [[0, 0, 0.6, 1], [0.6, 0, 0.4, 0.5], [0.6, 0.5, 0.4, 0.5]] },
    { name: 'One on top, two below', cells: [[0, 0, 1, 0.56], [0, 0.56, 0.5, 0.44], [0.5, 0.56, 0.5, 0.44]] },
    { name: 'Three in a row', cells: [[0, 0, T, 1], [T, 0, T, 1], [2 * T, 0, T, 1]] },
  ],
  4: [
    { name: 'Two by two', cells: [[0, 0, 0.5, 0.5], [0.5, 0, 0.5, 0.5], [0, 0.5, 0.5, 0.5], [0.5, 0.5, 0.5, 0.5]] },
    { name: 'One on top, three below', cells: [[0, 0, 1, 0.6], [0, 0.6, T, 0.4], [T, 0.6, T, 0.4], [2 * T, 0.6, T, 0.4]] },
    { name: 'One big, three beside it', cells: [[0, 0, 0.64, 1], [0.64, 0, 0.36, T], [0.64, T, 0.36, T], [0.64, 2 * T, 0.36, T]] },
  ],
}
export const gridOf = (n: number, pick: number): Cell[] => (GRIDS[n] ? (GRIDS[n][pick] ?? GRIDS[n][0]).cells : [[0, 0, 1, 1]])

/** Prints scattered on a table: centre x and y, width, height and tilt, as shares of the scrapbook area. */
export type Print = [x: number, y: number, w: number, h: number, deg: number]
export const SCATTER: Record<number, Print[]> = {
  1: [[0.5, 0.5, 0.8, 0.94, -2.5]],
  2: [[0.29, 0.44, 0.52, 0.8, -5], [0.71, 0.56, 0.52, 0.8, 4]],
  3: [[0.27, 0.3, 0.5, 0.56, -5], [0.74, 0.33, 0.48, 0.56, 4], [0.5, 0.73, 0.54, 0.52, -1.5]],
  4: [[0.27, 0.27, 0.5, 0.5, -4], [0.74, 0.26, 0.48, 0.5, 3.5], [0.26, 0.75, 0.48, 0.48, 3], [0.73, 0.74, 0.5, 0.5, -3]],
}
