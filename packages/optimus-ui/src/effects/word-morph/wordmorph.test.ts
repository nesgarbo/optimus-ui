import { Component, provideZonelessChangeDetection } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it } from 'vitest';
import { WordMorph } from './wordmorph';

@Component({
    standalone: true,
    imports: [WordMorph],
    template: `<p-word-morph [words]="['one', 'two']" [pt]="pt" />`
})
class Host {
    pt: any = {};
}

describe('WordMorph', () => {
    beforeEach(() => {
        TestBed.configureTestingModule({ providers: [provideZonelessChangeDetection()] });
    });

    it('renders the root with the p-word-morph class and keeps its text in the DOM', async () => {
        const fixture = TestBed.createComponent(Host);
        await fixture.whenStable();
        const root: HTMLElement = fixture.nativeElement.querySelector('p-word-morph');
        expect(root.classList.contains('p-word-morph')).toBe(true);
        expect(root.textContent?.trim().length).toBeGreaterThan(0);
        expect(root.querySelector('.p-word-morph-sr')).not.toBeNull();
        expect(root.querySelector('.p-word-morph-stage')).not.toBeNull();
        expect(root.querySelector('.p-word-morph-word')).not.toBeNull();
        expect(root.querySelector('.p-word-morph-svg')).not.toBeNull();
    });

    it('applies pass-through classes to the root and its parts', async () => {
        const fixture = TestBed.createComponent(Host);
        fixture.componentInstance.pt = { root: { class: 'pt-root' }, sr: { class: 'pt-sr' }, stage: { class: 'pt-stage' }, word: { class: 'pt-word' }, svg: { class: 'pt-svg' } };
        await fixture.whenStable();
        fixture.detectChanges();
        await fixture.whenStable();
        const root: HTMLElement = fixture.nativeElement.querySelector('p-word-morph');
        expect(root.classList.contains('pt-root')).toBe(true);
        expect(root.querySelector('.p-word-morph-sr')!.classList.contains('pt-sr')).toBe(true);
        expect(root.querySelector('.p-word-morph-stage')!.classList.contains('pt-stage')).toBe(true);
        expect(root.querySelector('.p-word-morph-word')!.classList.contains('pt-word')).toBe(true);
        expect(root.querySelector('.p-word-morph-svg')!.classList.contains('pt-svg')).toBe(true);
    });
});
