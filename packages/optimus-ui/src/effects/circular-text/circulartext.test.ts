import { Component, provideZonelessChangeDetection } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it } from 'vitest';
import { CircularText } from './circulartext';

@Component({
    standalone: true,
    imports: [CircularText],
    template: `<p-circular-text text="Hello " [pt]="pt" />`
})
class Host {
    pt: any = {};
}

describe('CircularText', () => {
    beforeEach(() => {
        TestBed.configureTestingModule({ providers: [provideZonelessChangeDetection()] });
    });

    it('renders the root with the p-circular-text class and keeps its text in the DOM', async () => {
        const fixture = TestBed.createComponent(Host);
        await fixture.whenStable();
        const root: HTMLElement = fixture.nativeElement.querySelector('p-circular-text');
        expect(root.classList.contains('p-circular-text')).toBe(true);
        expect(root.textContent?.trim().length).toBeGreaterThan(0);
        expect(root.querySelector('.p-circular-text-sr')).not.toBeNull();
        expect(root.querySelector('.p-circular-text-ring')).not.toBeNull();
        expect(root.querySelector('.p-circular-text-letter')).not.toBeNull();
    });

    it('applies pass-through classes to the root and its parts', async () => {
        const fixture = TestBed.createComponent(Host);
        fixture.componentInstance.pt = { root: { class: 'pt-root' }, sr: { class: 'pt-sr' }, ring: { class: 'pt-ring' }, letter: { class: 'pt-letter' } };
        await fixture.whenStable();
        fixture.detectChanges();
        await fixture.whenStable();
        const root: HTMLElement = fixture.nativeElement.querySelector('p-circular-text');
        expect(root.classList.contains('pt-root')).toBe(true);
        expect(root.querySelector('.p-circular-text-sr')!.classList.contains('pt-sr')).toBe(true);
        expect(root.querySelector('.p-circular-text-ring')!.classList.contains('pt-ring')).toBe(true);
        expect(root.querySelector('.p-circular-text-letter')!.classList.contains('pt-letter')).toBe(true);
    });
});
