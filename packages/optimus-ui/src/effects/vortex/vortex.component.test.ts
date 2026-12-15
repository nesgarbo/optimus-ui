import { Component, provideZonelessChangeDetection } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { Vortex } from './vortex';

@Component({
    standalone: true,
    imports: [Vortex],
    template: `<p-vortex [pt]="pt"><span class="inner">Hello</span></p-vortex>`
})
class Host {
    pt: any = {};
}

describe('Vortex', () => {
    beforeEach(() => {
        TestBed.configureTestingModule({ providers: [provideZonelessChangeDetection()] });
    });

    it('renders the root with the p-vortex class and a hidden decorative part', async () => {
        const fixture = TestBed.createComponent(Host);
        await fixture.whenStable();
        const root: HTMLElement = fixture.nativeElement.querySelector('p-vortex');
        expect(root.classList.contains('p-vortex')).toBe(true);
        expect(root.querySelector('.p-vortex-background')!.getAttribute('aria-hidden')).toBe('true');
        expect(root.querySelector('.p-vortex-content .inner')?.textContent).toBe('Hello');
    });

    it('applies pass-through classes to every part', async () => {
        const fixture = TestBed.createComponent(Host);
        fixture.componentInstance.pt = { root: { class: 'pt-root' }, background: { class: 'pt-background' }, svg: { class: 'pt-svg' }, wave: { class: 'pt-wave' }, content: { class: 'pt-content' } };
        await fixture.whenStable();
        fixture.detectChanges();
        await fixture.whenStable();
        const root: HTMLElement = fixture.nativeElement.querySelector('p-vortex');
        expect(root.classList.contains('pt-root')).toBe(true);
        expect(root.querySelector('.p-vortex-background')!.classList.contains('pt-background')).toBe(true);
        expect(root.querySelector('.p-vortex-svg')!.classList.contains('pt-svg')).toBe(true);
        expect(root.querySelector('.p-vortex-wave')!.classList.contains('pt-wave')).toBe(true);
        expect(root.querySelector('.p-vortex-content')!.classList.contains('pt-content')).toBe(true);
    });

    it('settles on a backend: the GPU canvas, or the SVG waves when WebGPU is not usable', async () => {
        const fixture = TestBed.createComponent(Host);
        await fixture.whenStable();
        const vortex: Vortex = fixture.debugElement.query(By.directive(Vortex)).componentInstance;
        await vi.waitFor(() => expect(['webgpu', 'svg']).toContain(vortex.backend()), { timeout: 4000 });
        fixture.detectChanges();
        const root: HTMLElement = fixture.nativeElement.querySelector('p-vortex');
        const canvas = root.querySelector('canvas')!;
        if (vortex.backend() === 'svg') {
            expect(canvas.hidden).toBe(true);
            expect(root.querySelector('svg .p-vortex-wave')).not.toBeNull();
        } else {
            expect(canvas.hidden).toBe(false);
            expect(root.querySelector('svg')).toBeNull();
        }
    });
});
