import { describe, expect, it } from 'vitest';
import { landGrid } from '@openng/optimus-ui/effects/globe';
import { DOTTED_MAP_SHADER } from './dotted-map.shader';
import { landFlags, MAX_ROUTES, packRoutes } from './dotted-map.logic';

describe('landFlags', () => {
    it('flags exactly the dots of landGrid', () => {
        for (const rows of [30, 100, 137]) {
            const f = landFlags(rows);
            expect(f.data.length).toBe(f.rows * f.cols);
            expect(f.data.filter((v) => v === 255).length).toBe(landGrid(rows).length);
            expect(f.data.every((v) => v === 0 || v === 255)).toBe(true);
        }
    });

    it('puts each dot at its row and column', () => {
        const f = landFlags(100);
        for (const d of landGrid(100).slice(0, 400)) {
            const r = Math.floor((90 - d.lat) / f.step);
            const shift = r % 2 ? f.step / 2 : 0;
            const j = Math.floor((d.lng + 180 - shift) / f.step);
            expect(f.data[r * f.cols + j]).toBe(255);
        }
    });

    it('keeps a minimum of 10 rows and the same step rules as landGrid', () => {
        const f = landFlags(2);
        expect(f.rows).toBe(10);
        expect(f.step).toBe(18);
    });
});

describe('packRoutes', () => {
    const route = { start: { lat: 90, lng: -180 }, end: { lat: -90, lng: 180 } };

    it('maps coordinates to degrees from the west and north edges', () => {
        expect(packRoutes([route])).toEqual([[0, 0, 360, 180]]);
    });

    it('draws at most MAX_ROUTES lines', () => {
        expect(packRoutes(Array.from({ length: MAX_ROUTES + 5 }, () => route)).length).toBe(MAX_ROUTES);
    });
});

describe('DOTTED_MAP_SHADER', () => {
    it('declares every uniform in GLSL and reads the data texture', () => {
        const { uniforms, glsl, wgsl, texture } = DOTTED_MAP_SHADER;
        expect(new Set(uniforms).size).toBe(uniforms.length);
        for (const name of uniforms) expect(glsl).toMatch(new RegExp(`uniform vec[34] ${name};`));
        expect(texture).toBe(true);
        expect(glsl).toContain('uniform sampler2D uData');
        expect(wgsl).toContain('textureLoad(dataTex');
    });
});
