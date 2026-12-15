import { Component, provideZonelessChangeDetection } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it } from 'vitest';
import { WordPullup } from './wordpullup';

@Component({
    standalone: true,
    imports: [WordPullup],
    template: `<p-word-pullup words="one two" [pt]="pt" />`
})
class Host {
    pt: any = {};
}

describe('WordPullup', () => {
    beforeEach(() => {
        TestBed.configureTestingModule({ providers: [provideZonelessChangeDetection()] });
    });

    it('renders the root with the p-word-pullup class and keeps its text in the DOM', async () => {
        const fixture = TestBed.createComponent(Host);
        await fixture.whenStable();
        const root: HTMLElement = fixture.nativeElement.querySelector('p-word-pullup');
        expect(root.classList.contains('p-word-pullup')).toBe(true);
        expect(root.textContent?.trim().length).toBeGreaterThan(0);
        expect(root.querySelector('.p-word-pullup-mask')).not.toBeNull();
        expect(root.querySelector('.p-word-pullup-word')).not.toBeNull();
    });

    it('applies pass-through classes to the root and its parts', async () => {
        const fixture = TestBed.createComponent(Host);
        fixture.componentInstance.pt = { root: { class: 'pt-root' }, mask: { class: 'pt-mask' }, word: { class: 'pt-word' } };
        await fixture.whenStable();
        fixture.detectChanges();
        await fixture.whenStable();
        const root: HTMLElement = fixture.nativeElement.querySelector('p-word-pullup');
        expect(root.classList.contains('pt-root')).toBe(true);
        expect(root.querySelector('.p-word-pullup-mask')!.classList.contains('pt-mask')).toBe(true);
        expect(root.querySelector('.p-word-pullup-word')!.classList.contains('pt-word')).toBe(true);
    });
});
