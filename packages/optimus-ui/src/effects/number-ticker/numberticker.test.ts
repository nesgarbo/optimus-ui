import { Component, provideZonelessChangeDetection } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it } from 'vitest';
import { NumberTicker } from './numberticker';

@Component({
    standalone: true,
    imports: [NumberTicker],
    template: `<p-number-ticker [value]="10" [pt]="pt" />`
})
class Host {
    pt: any = {};
}

describe('NumberTicker', () => {
    beforeEach(() => {
        TestBed.configureTestingModule({ providers: [provideZonelessChangeDetection()] });
    });

    it('renders the root with the p-number-ticker class and keeps its text in the DOM', async () => {
        const fixture = TestBed.createComponent(Host);
        await fixture.whenStable();
        const root: HTMLElement = fixture.nativeElement.querySelector('p-number-ticker');
        expect(root.classList.contains('p-number-ticker')).toBe(true);
        expect(root.textContent?.trim().length).toBeGreaterThan(0);
        expect(root.querySelector('.p-number-ticker-sr')).not.toBeNull();
        expect(root.querySelector('.p-number-ticker-value')).not.toBeNull();
    });

    it('applies pass-through classes to the root and its parts', async () => {
        const fixture = TestBed.createComponent(Host);
        fixture.componentInstance.pt = { root: { class: 'pt-root' }, sr: { class: 'pt-sr' }, value: { class: 'pt-value' } };
        await fixture.whenStable();
        fixture.detectChanges();
        await fixture.whenStable();
        const root: HTMLElement = fixture.nativeElement.querySelector('p-number-ticker');
        expect(root.classList.contains('pt-root')).toBe(true);
        expect(root.querySelector('.p-number-ticker-sr')!.classList.contains('pt-sr')).toBe(true);
        expect(root.querySelector('.p-number-ticker-value')!.classList.contains('pt-value')).toBe(true);
    });
});
