import { Component, provideZonelessChangeDetection } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it } from 'vitest';
import { GlitchText } from './glitchtext';

@Component({
    standalone: true,
    imports: [GlitchText],
    template: `<p-glitch-text text="Hello" [pt]="pt" />`
})
class Host {
    pt: any = {};
}

describe('GlitchText', () => {
    beforeEach(() => {
        TestBed.configureTestingModule({ providers: [provideZonelessChangeDetection()] });
    });

    it('renders the root with the p-glitch-text class and keeps its text in the DOM', async () => {
        const fixture = TestBed.createComponent(Host);
        await fixture.whenStable();
        const root: HTMLElement = fixture.nativeElement.querySelector('p-glitch-text');
        expect(root.classList.contains('p-glitch-text')).toBe(true);
        expect(root.textContent?.trim().length).toBeGreaterThan(0);
        expect(root.querySelector('.p-glitch-text-base')).not.toBeNull();
        expect(root.querySelector('.p-glitch-text-a')).not.toBeNull();
        expect(root.querySelector('.p-glitch-text-b')).not.toBeNull();
    });

    it('applies pass-through classes to the root and its parts', async () => {
        const fixture = TestBed.createComponent(Host);
        fixture.componentInstance.pt = { root: { class: 'pt-root' }, base: { class: 'pt-base' }, layerFirst: { class: 'pt-layerFirst' }, layerSecond: { class: 'pt-layerSecond' } };
        await fixture.whenStable();
        fixture.detectChanges();
        await fixture.whenStable();
        const root: HTMLElement = fixture.nativeElement.querySelector('p-glitch-text');
        expect(root.classList.contains('pt-root')).toBe(true);
        expect(root.querySelector('.p-glitch-text-base')!.classList.contains('pt-base')).toBe(true);
        expect(root.querySelector('.p-glitch-text-a')!.classList.contains('pt-layerFirst')).toBe(true);
        expect(root.querySelector('.p-glitch-text-b')!.classList.contains('pt-layerSecond')).toBe(true);
    });
});
