import { Component, provideZonelessChangeDetection } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it } from 'vitest';
import { SplitText } from './splittext';

@Component({
    standalone: true,
    imports: [SplitText],
    template: `<p-split-text text="one two" [pt]="pt" />`
})
class Host {
    pt: any = {};
}

describe('SplitText', () => {
    beforeEach(() => {
        TestBed.configureTestingModule({ providers: [provideZonelessChangeDetection()] });
    });

    it('renders the root with the p-split-text class and keeps its text in the DOM', async () => {
        const fixture = TestBed.createComponent(Host);
        await fixture.whenStable();
        const root: HTMLElement = fixture.nativeElement.querySelector('p-split-text');
        expect(root.classList.contains('p-split-text')).toBe(true);
        expect(root.textContent?.trim().length).toBeGreaterThan(0);
        expect(root.querySelector('.p-split-text-sr')).not.toBeNull();
        expect(root.querySelector('.p-split-text-group')).not.toBeNull();
        expect(root.querySelector('.p-split-text-unit')).not.toBeNull();
    });

    it('applies pass-through classes to the root and its parts', async () => {
        const fixture = TestBed.createComponent(Host);
        fixture.componentInstance.pt = { root: { class: 'pt-root' }, sr: { class: 'pt-sr' }, group: { class: 'pt-group' }, unit: { class: 'pt-unit' } };
        await fixture.whenStable();
        fixture.detectChanges();
        await fixture.whenStable();
        const root: HTMLElement = fixture.nativeElement.querySelector('p-split-text');
        expect(root.classList.contains('pt-root')).toBe(true);
        expect(root.querySelector('.p-split-text-sr')!.classList.contains('pt-sr')).toBe(true);
        expect(root.querySelector('.p-split-text-group')!.classList.contains('pt-group')).toBe(true);
        expect(root.querySelector('.p-split-text-unit')!.classList.contains('pt-unit')).toBe(true);
    });
});
