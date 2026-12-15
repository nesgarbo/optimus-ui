import { Component, provideZonelessChangeDetection } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it } from 'vitest';
import { CrypticText } from './cryptictext';

@Component({
    standalone: true,
    imports: [CrypticText],
    template: `<p-cryptic-text text="Hello" [pt]="pt" />`
})
class Host {
    pt: any = {};
}

describe('CrypticText', () => {
    beforeEach(() => {
        TestBed.configureTestingModule({ providers: [provideZonelessChangeDetection()] });
    });

    it('renders the root with the p-cryptic-text class and keeps its text in the DOM', async () => {
        const fixture = TestBed.createComponent(Host);
        await fixture.whenStable();
        const root: HTMLElement = fixture.nativeElement.querySelector('p-cryptic-text');
        expect(root.classList.contains('p-cryptic-text')).toBe(true);
        expect(root.textContent?.trim().length).toBeGreaterThan(0);
        expect(root.querySelector('.p-cryptic-text-sr')).not.toBeNull();
        expect(root.querySelector('.p-cryptic-text-text')).not.toBeNull();
    });

    it('applies pass-through classes to the root and its parts', async () => {
        const fixture = TestBed.createComponent(Host);
        fixture.componentInstance.pt = { root: { class: 'pt-root' }, sr: { class: 'pt-sr' }, text: { class: 'pt-text' } };
        await fixture.whenStable();
        fixture.detectChanges();
        await fixture.whenStable();
        const root: HTMLElement = fixture.nativeElement.querySelector('p-cryptic-text');
        expect(root.classList.contains('pt-root')).toBe(true);
        expect(root.querySelector('.p-cryptic-text-sr')!.classList.contains('pt-sr')).toBe(true);
        expect(root.querySelector('.p-cryptic-text-text')!.classList.contains('pt-text')).toBe(true);
    });
});
