/** Number of columns and rows that fit a canvas. */
export function gridSize(width: number, height: number, square: number, gap: number): { cols: number; rows: number } {
    const cell = Math.max(1, square + gap);
    return { cols: Math.ceil(width / cell), rows: Math.ceil(height / cell) };
}
