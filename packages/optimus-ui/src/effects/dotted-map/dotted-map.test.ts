import { Component, provideZonelessChangeDetection } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { DottedMap } from './dotted-map';

// Quiet stub: observers never fire.
class FakeObserver {
    observe() {}
    unobserve() {}
    disconnect() {}
}

@Component({
    standalone: true,
    imports: [DottedMap],
    template: `<p-dotted-map [pt]="pt"></p-dotted-map>`
})
class Host {
    pt: any = {};
}

describe('DottedMap', () => {
    beforeEach(() => {
        vi.stubGlobal('IntersectionObserver', FakeObserver);
        vi.stubGlobal('ResizeObserver', FakeObserver);
        TestBed.configureTestingModule({ providers: [provideZonelessChangeDetection()] });
    });

    afterEach(() => vi.unstubAllGlobals());

    it('renders the root with the p-dotted-map class', async () => {
        const fixture = TestBed.createComponent(Host);
        await fixture.whenStable();
        const root: HTMLElement = fixture.nativeElement.querySelector('p-dotted-map');
        expect(root.classList.contains('p-dotted-map')).toBe(true);
        expect(root.querySelector('canvas')!.getAttribute('role')).toBe('img');
    });

    it('applies pass-through classes', async () => {
        const fixture = TestBed.createComponent(Host);
        fixture.componentInstance.pt = { root: { class: 'pt-root' }, canvas: { class: 'pt-canvas' } };
        await fixture.whenStable();
        fixture.detectChanges();
        await fixture.whenStable();
        const root: HTMLElement = fixture.nativeElement.querySelector('p-dotted-map');
        expect(root.classList.contains('pt-root')).toBe(true);
        expect(root.querySelector('canvas')!.classList.contains('pt-canvas')).toBe(true);
    });

    describe('backend chain', () => {
        const visibleCanvases = (fixture: ComponentFixture<Host>) => (Array.from(fixture.nativeElement.querySelectorAll('canvas')) as HTMLCanvasElement[]).filter((c) => !c.hidden);

        it('settles on a backend and shows exactly one canvas', async () => {
            const fixture = TestBed.createComponent(Host);
            await fixture.whenStable();
            const fx: DottedMap = fixture.debugElement.children[0].componentInstance;
            await vi.waitFor(() => expect(fx.backend()).not.toBe('pending'), { timeout: 5000 });
            fixture.detectChanges();
            await fixture.whenStable();
            expect(['webgpu', 'webgl2', 'canvas2d']).toContain(fx.backend());
            expect(visibleCanvases(fixture).length).toBe(1);
        });

        it('ends on the Canvas2D canvas when no GPU context can be created', async () => {
            const real = HTMLCanvasElement.prototype.getContext;
            vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockImplementation(function (this: HTMLCanvasElement, type: string, ...rest: unknown[]) {
                return type === '2d' ? (real as (...a: unknown[]) => unknown).call(this, type, ...rest) : null;
            } as never);
            const fixture = TestBed.createComponent(Host);
            await fixture.whenStable();
            const fx: DottedMap = fixture.debugElement.children[0].componentInstance;
            await vi.waitFor(() => expect(fx.backend()).toBe('canvas2d'), { timeout: 5000 });
            fixture.detectChanges();
            await fixture.whenStable();
            const canvases = fixture.nativeElement.querySelectorAll('canvas') as NodeListOf<HTMLCanvasElement>;
            expect(canvases[0].hidden).toBe(true);
            expect(canvases[1].hidden).toBe(false);
        });
    });
});
