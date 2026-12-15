import { Component, provideZonelessChangeDetection } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it } from 'vitest';
import { Noise } from './noise';

@Component({
    standalone: true,
    imports: [Noise],
    template: `<p-noise [pt]="pt"><span class="inner">Hello</span></p-noise>`
})
class Host {
    pt: any = {};
}

describe('Noise', () => {
    beforeEach(() => {
        TestBed.configureTestingModule({ providers: [provideZonelessChangeDetection()] });
    });

    it('renders the root with the p-noise class and a hidden decorative part', async () => {
        const fixture = TestBed.createComponent(Host);
        await fixture.whenStable();
        const root: HTMLElement = fixture.nativeElement.querySelector('p-noise');
        expect(root.classList.contains('p-noise')).toBe(true);
        expect(root.querySelector('.p-noise-canvas')!.getAttribute('aria-hidden')).toBe('true');
    });

    it('applies pass-through classes to every part', async () => {
        const fixture = TestBed.createComponent(Host);
        fixture.componentInstance.pt = { root: { class: 'pt-root' }, canvas: { class: 'pt-canvas' } };
        await fixture.whenStable();
        fixture.detectChanges();
        await fixture.whenStable();
        const root: HTMLElement = fixture.nativeElement.querySelector('p-noise');
        expect(root.classList.contains('pt-root')).toBe(true);
        expect(root.querySelector('.p-noise-canvas')!.classList.contains('pt-canvas')).toBe(true);
    });
});
