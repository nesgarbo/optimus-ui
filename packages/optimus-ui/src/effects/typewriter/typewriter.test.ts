import { Component, provideZonelessChangeDetection } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it } from 'vitest';
import { Typewriter } from './typewriter';

@Component({
    standalone: true,
    imports: [Typewriter],
    template: `<p-typewriter [words]="['one', 'two']" [pt]="pt" />`
})
class Host {
    pt: any = {};
}

describe('Typewriter', () => {
    beforeEach(() => {
        TestBed.configureTestingModule({ providers: [provideZonelessChangeDetection()] });
    });

    it('renders the root with the p-typewriter class and keeps its text in the DOM', async () => {
        const fixture = TestBed.createComponent(Host);
        await fixture.whenStable();
        const root: HTMLElement = fixture.nativeElement.querySelector('p-typewriter');
        expect(root.classList.contains('p-typewriter')).toBe(true);
        expect(root.textContent?.trim().length).toBeGreaterThan(0);
        expect(root.querySelector('.p-typewriter-sr')).not.toBeNull();
        expect(root.querySelector('.p-typewriter-text')).not.toBeNull();
        expect(root.querySelector('.p-typewriter-cursor')).not.toBeNull();
    });

    it('applies pass-through classes to the root and its parts', async () => {
        const fixture = TestBed.createComponent(Host);
        fixture.componentInstance.pt = { root: { class: 'pt-root' }, sr: { class: 'pt-sr' }, text: { class: 'pt-text' }, cursor: { class: 'pt-cursor' } };
        await fixture.whenStable();
        fixture.detectChanges();
        await fixture.whenStable();
        const root: HTMLElement = fixture.nativeElement.querySelector('p-typewriter');
        expect(root.classList.contains('pt-root')).toBe(true);
        expect(root.querySelector('.p-typewriter-sr')!.classList.contains('pt-sr')).toBe(true);
        expect(root.querySelector('.p-typewriter-text')!.classList.contains('pt-text')).toBe(true);
        expect(root.querySelector('.p-typewriter-cursor')!.classList.contains('pt-cursor')).toBe(true);
    });
});
