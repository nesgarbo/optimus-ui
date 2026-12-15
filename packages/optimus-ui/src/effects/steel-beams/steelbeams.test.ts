import { Component, provideZonelessChangeDetection } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it } from 'vitest';
import { SteelBeams } from './steelbeams';

@Component({
    standalone: true,
    imports: [SteelBeams],
    template: `<p-steel-beams [pt]="pt"><span class="inner">Hello</span></p-steel-beams>`
})
class Host {
    pt: any = {};
}

describe('SteelBeams', () => {
    beforeEach(() => {
        TestBed.configureTestingModule({ providers: [provideZonelessChangeDetection()] });
    });

    it('renders the root with the p-steel-beams class and a hidden decorative part', async () => {
        const fixture = TestBed.createComponent(Host);
        await fixture.whenStable();
        const root: HTMLElement = fixture.nativeElement.querySelector('p-steel-beams');
        expect(root.classList.contains('p-steel-beams')).toBe(true);
        expect(root.querySelector('.p-steel-beams-canvas')!.getAttribute('aria-hidden')).toBe('true');
        expect(root.querySelector('.p-steel-beams-content .inner')?.textContent).toBe('Hello');
    });

    it('applies pass-through classes to every part', async () => {
        const fixture = TestBed.createComponent(Host);
        fixture.componentInstance.pt = { root: { class: 'pt-root' }, canvas: { class: 'pt-canvas' }, content: { class: 'pt-content' } };
        await fixture.whenStable();
        fixture.detectChanges();
        await fixture.whenStable();
        const root: HTMLElement = fixture.nativeElement.querySelector('p-steel-beams');
        expect(root.classList.contains('pt-root')).toBe(true);
        expect(root.querySelector('.p-steel-beams-canvas')!.classList.contains('pt-canvas')).toBe(true);
        expect(root.querySelector('.p-steel-beams-content')!.classList.contains('pt-content')).toBe(true);
    });
});
