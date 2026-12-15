import { Component, provideZonelessChangeDetection } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it } from 'vitest';
import { DarkVeil } from './darkveil';

@Component({
    standalone: true,
    imports: [DarkVeil],
    template: `<p-dark-veil [pt]="pt"><span class="inner">Hello</span></p-dark-veil>`
})
class Host {
    pt: any = {};
}

describe('DarkVeil', () => {
    beforeEach(() => {
        TestBed.configureTestingModule({ providers: [provideZonelessChangeDetection()] });
    });

    it('renders the root with the p-dark-veil class and a hidden decorative part', async () => {
        const fixture = TestBed.createComponent(Host);
        await fixture.whenStable();
        const root: HTMLElement = fixture.nativeElement.querySelector('p-dark-veil');
        expect(root.classList.contains('p-dark-veil')).toBe(true);
        expect(root.querySelector('.p-dark-veil-canvas')!.getAttribute('aria-hidden')).toBe('true');
        expect(root.querySelector('.p-dark-veil-content .inner')?.textContent).toBe('Hello');
    });

    it('applies pass-through classes to every part', async () => {
        const fixture = TestBed.createComponent(Host);
        fixture.componentInstance.pt = { root: { class: 'pt-root' }, canvas: { class: 'pt-canvas' }, content: { class: 'pt-content' } };
        await fixture.whenStable();
        fixture.detectChanges();
        await fixture.whenStable();
        const root: HTMLElement = fixture.nativeElement.querySelector('p-dark-veil');
        expect(root.classList.contains('pt-root')).toBe(true);
        expect(root.querySelector('.p-dark-veil-canvas')!.classList.contains('pt-canvas')).toBe(true);
        expect(root.querySelector('.p-dark-veil-content')!.classList.contains('pt-content')).toBe(true);
    });
});
