export interface BeamGeometry {
    width: number;
    height: number;
    path: string;
    vertical: boolean;
}

/** Build the SVG path between two points. `curvature` bends a quadratic curve, 0 draws a line. */
export function beamPath(sx: number, sy: number, ex: number, ey: number, curvature: number): { path: string; vertical: boolean } {
    const vertical = Math.abs(ey - sy) > Math.abs(ex - sx);
    if (!curvature) return { path: `M ${sx},${sy} L ${ex},${ey}`, vertical };
    const mx = (sx + ex) / 2;
    const my = (sy + ey) / 2;
    return { path: `M ${sx},${sy} Q ${vertical ? mx - curvature : mx},${vertical ? my : my - curvature} ${ex},${ey}`, vertical };
}

/** From and to values of the gradient vector for the SMIL animation. */
export function beamGradient(vertical: boolean, reverse: boolean): { x1: string; x2: string; y1: string; y2: string } {
    const z = '0%;0%';
    if (vertical) return reverse ? { x1: z, x2: z, y1: '90%;-10%', y2: '100%;0%' } : { x1: z, x2: z, y1: '10%;110%', y2: '0%;100%' };
    return reverse ? { x1: '90%;-10%', x2: '100%;0%', y1: z, y2: z } : { x1: '10%;110%', x2: '0%;100%', y1: z, y2: z };
}
