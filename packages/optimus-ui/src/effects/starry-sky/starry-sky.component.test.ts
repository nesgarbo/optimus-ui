import { Component, provideZonelessChangeDetection } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { StarrySky } from './starry-sky';

@Component({
    standalone: true,
    imports: [StarrySky],
    template: `<p-starry-sky [pt]="pt"><span class="inner">Hello</span></p-starry-sky>`
})
class Host {
    pt: any = {};
}

describe('StarrySky component', () => {
    beforeEach(() => {
        TestBed.configureTestingModule({ providers: [provideZonelessChangeDetection()] });
    });

    it('renders the root with the p-starrysky class, hidden decoration and the projected content', async () => {
        const fixture = TestBed.createComponent(Host);
        await fixture.whenStable();
        const root: HTMLElement = fixture.nativeElement.querySelector('p-starry-sky');
        expect(root.classList.contains('p-starrysky')).toBe(true);
        expect(root.querySelector('.p-starrysky-canvas')!.getAttribute('aria-hidden')).toBe('true');
        expect(root.querySelector('.inner')?.textContent).toBe('Hello');
    });

    it('applies pass-through classes to every part', async () => {
        const fixture = TestBed.createComponent(Host);
        fixture.componentInstance.pt = { root: { class: 'pt-root' }, canvas: { class: 'pt-canvas' } };
        await fixture.whenStable();
        fixture.detectChanges();
        await fixture.whenStable();
        const root: HTMLElement = fixture.nativeElement.querySelector('p-starry-sky');
        expect(root.classList.contains('pt-root')).toBe(true);
        expect(root.querySelector('.p-starrysky-canvas')!.classList.contains('pt-canvas')).toBe(true);
    });

    it('settles on a backend and shows only the matching canvas', async () => {
        const fixture = TestBed.createComponent(Host);
        await fixture.whenStable();
        const sky: StarrySky = fixture.debugElement.query(By.directive(StarrySky)).componentInstance;
        await vi.waitFor(() => expect(['webgpu', 'webgl2', 'canvas2d']).toContain(sky.backend()), { timeout: 4000 });
        fixture.detectChanges();
        const canvases = (fixture.nativeElement as HTMLElement).querySelectorAll<HTMLCanvasElement>('.p-starrysky-canvas');
        expect(canvases).toHaveLength(2);
        const [gpu, flat] = Array.from(canvases);
        expect(gpu.hidden).toBe(sky.backend() === 'canvas2d');
        expect(flat.hidden).toBe(sky.backend() !== 'canvas2d');
    });
});
