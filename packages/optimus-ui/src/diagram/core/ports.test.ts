import { describe, expect, it } from 'vitest';
import { rotateMatrix, translateMatrix } from './geometry';
import { detectPortSide, portAllows, portLayoutPosition, resolveDiagramPortSide, resolveDiagramPorts, worldPortSide } from './ports';

describe('port positions', () => {
    it('keeps a fixed port in local units and scales a dynamic one with the size', () => {
        expect(portLayoutPosition({ position: { x: 160, y: 45 } }, 300, 90)).toEqual({ x: 160, y: 45 });
        expect(portLayoutPosition({ position: { x: 1, y: 0.5 }, mode: 'dynamic' }, 300, 90)).toEqual({ x: 300, y: 45 });
    });

    it('lets a measured anchor override either mode and places ports in the world', () => {
        const ports = resolveDiagramPorts(
            [
                { id: 'a', position: { x: 10, y: 10 } },
                { id: 'b', position: { x: 1, y: 0.5 }, mode: 'dynamic' }
            ],
            100,
            50,
            translateMatrix(1000, 2000),
            new Map([['a', { x: 20, y: 5 }]])
        );
        expect(ports[0]).toEqual({ id: 'a', layoutPosition: { x: 10, y: 10 }, position: { x: 1020, y: 2005 } });
        expect(ports[1].position).toEqual({ x: 1100, y: 2025 });
    });

    it('follows node rotation', () => {
        const ports = resolveDiagramPorts([{ id: 'p', position: { x: 100, y: 25 } }], 100, 50, rotateMatrix(90, { x: 50, y: 25 }));
        expect(ports[0].position.x).toBeCloseTo(50, 6);
        expect(ports[0].position.y).toBeCloseTo(75, 6);
    });
});

describe('port sides', () => {
    it('detects the nearest node edge', () => {
        expect(detectPortSide({ x: 100, y: 25 }, 100, 50)).toBe('right');
        expect(detectPortSide({ x: 0, y: 25 }, 100, 50)).toBe('left');
        expect(detectPortSide({ x: 50, y: 0 }, 100, 50)).toBe('top');
        expect(detectPortSide({ x: 50, y: 50 }, 100, 50)).toBe('bottom');
        expect(detectPortSide({ x: 50, y: 50 }, 100, 100)).toBe('right');
    });

    it('rotates a local side into a world side', () => {
        expect(worldPortSide('right', rotateMatrix(90))).toBe('bottom');
        expect(worldPortSide('right', rotateMatrix(180))).toBe('left');
        expect(worldPortSide('top', translateMatrix(5, 5))).toBe('top');
    });

    it('prefers a configured side, by node-qualified or plain port id', () => {
        const port = { id: 'p', layoutPosition: { x: 100, y: 25 } };
        const m = rotateMatrix(0);
        expect(resolveDiagramPortSide(port, { x: 100, y: 25 }, 100, 50, m)).toBe('right');
        expect(resolveDiagramPortSide(port, { x: 100, y: 25 }, 100, 50, m, new Map([['p', 'top' as const]]))).toBe('top');
        expect(
            resolveDiagramPortSide(
                port,
                { x: 100, y: 25 },
                100,
                50,
                m,
                new Map([
                    ['p', 'top' as const],
                    ['n:p', 'left' as const]
                ]),
                'n'
            )
        ).toBe('left');
    });

    it('checks direction compatibility', () => {
        expect(portAllows({}, 'source')).toBe(true);
        expect(portAllows({ direction: 'in' }, 'source')).toBe(false);
        expect(portAllows({ direction: 'in' }, 'target')).toBe(true);
        expect(portAllows({ direction: 'out' }, 'target')).toBe(false);
    });
});
