import { Component, provideZonelessChangeDetection } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it } from 'vitest';
import { FuzzyText } from './fuzzytext';

@Component({
    standalone: true,
    imports: [FuzzyText],
    template: `<p-fuzzy-text text="Hello" [pt]="pt" />`
})
class Host {
    pt: any = {};
}

describe('FuzzyText', () => {
    beforeEach(() => {
        TestBed.configureTestingModule({ providers: [provideZonelessChangeDetection()] });
    });

    it('renders the root with the p-fuzzy-text class and keeps its text in the DOM', async () => {
        const fixture = TestBed.createComponent(Host);
        await fixture.whenStable();
        const root: HTMLElement = fixture.nativeElement.querySelector('p-fuzzy-text');
        expect(root.classList.contains('p-fuzzy-text')).toBe(true);
        expect(root.textContent?.trim().length).toBeGreaterThan(0);
        expect(root.querySelector('.p-fuzzy-text-sr')).not.toBeNull();
        expect(root.querySelector('.p-fuzzy-text-canvas')).not.toBeNull();
    });

    it('applies pass-through classes to the root and its parts', async () => {
        const fixture = TestBed.createComponent(Host);
        fixture.componentInstance.pt = { root: { class: 'pt-root' }, sr: { class: 'pt-sr' }, canvas: { class: 'pt-canvas' } };
        await fixture.whenStable();
        fixture.detectChanges();
        await fixture.whenStable();
        const root: HTMLElement = fixture.nativeElement.querySelector('p-fuzzy-text');
        expect(root.classList.contains('pt-root')).toBe(true);
        expect(root.querySelector('.p-fuzzy-text-sr')!.classList.contains('pt-sr')).toBe(true);
        expect(root.querySelector('.p-fuzzy-text-canvas')!.classList.contains('pt-canvas')).toBe(true);
    });
});
