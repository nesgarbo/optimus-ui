import { Component, provideZonelessChangeDetection } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { FlickeringGrid } from './flickering-grid';

@Component({
    standalone: true,
    imports: [FlickeringGrid],
    template: `<p-flickering-grid [pt]="pt"><span class="inner">Hello</span></p-flickering-grid>`
})
class Host {
    pt: any = {};
}

describe('FlickeringGrid component', () => {
    beforeEach(() => {
        TestBed.configureTestingModule({ providers: [provideZonelessChangeDetection()] });
    });

    it('renders the root with the p-flickeringgrid class, hidden decoration and the projected content', async () => {
        const fixture = TestBed.createComponent(Host);
        await fixture.whenStable();
        const root: HTMLElement = fixture.nativeElement.querySelector('p-flickering-grid');
        expect(root.classList.contains('p-flickeringgrid')).toBe(true);
        expect(root.querySelector('.p-flickeringgrid-canvas')!.getAttribute('aria-hidden')).toBe('true');
        expect(root.querySelector('.inner')?.textContent).toBe('Hello');
    });

    it('applies pass-through classes to every part', async () => {
        const fixture = TestBed.createComponent(Host);
        fixture.componentInstance.pt = { root: { class: 'pt-root' }, canvas: { class: 'pt-canvas' } };
        await fixture.whenStable();
        fixture.detectChanges();
        await fixture.whenStable();
        const root: HTMLElement = fixture.nativeElement.querySelector('p-flickering-grid');
        expect(root.classList.contains('pt-root')).toBe(true);
        expect(root.querySelector('.p-flickeringgrid-canvas')!.classList.contains('pt-canvas')).toBe(true);
    });

    describe('backend chain', () => {
        const visibleCanvases = (fixture: ComponentFixture<Host>) => (Array.from(fixture.nativeElement.querySelectorAll('canvas')) as HTMLCanvasElement[]).filter((c) => !c.hidden);

        it('settles on a backend and shows exactly one canvas', async () => {
            const fixture = TestBed.createComponent(Host);
            await fixture.whenStable();
            const fx: FlickeringGrid = fixture.debugElement.children[0].componentInstance;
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
            const fx: FlickeringGrid = fixture.debugElement.children[0].componentInstance;
            await vi.waitFor(() => expect(fx.backend()).toBe('canvas2d'), { timeout: 5000 });
            fixture.detectChanges();
            await fixture.whenStable();
            const canvases = fixture.nativeElement.querySelectorAll('canvas') as NodeListOf<HTMLCanvasElement>;
            expect(canvases[0].hidden).toBe(true);
            expect(canvases[1].hidden).toBe(false);
        });
    });
});
