import { Component, provideZonelessChangeDetection } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it } from 'vitest';
import { StarrySky } from './starry-sky';

@Component({
    standalone: true,
    imports: [StarrySky],
    template: `<p-starry-sky [pt]="pt"><span class="inner">Hello</span></p-starry-sky>`
})
class Host {
    pt: any = {};
}

describe('StarrySky component', () => {
    beforeEach(() => {
        TestBed.configureTestingModule({ providers: [provideZonelessChangeDetection()] });
    });

    it('renders the root with the p-starrysky class, hidden decoration and the projected content', async () => {
        const fixture = TestBed.createComponent(Host);
        await fixture.whenStable();
        const root: HTMLElement = fixture.nativeElement.querySelector('p-starry-sky');
        expect(root.classList.contains('p-starrysky')).toBe(true);
        expect(root.querySelector('.p-starrysky-canvas')!.getAttribute('aria-hidden')).toBe('true');
        expect(root.querySelector('.inner')?.textContent).toBe('Hello');
    });

    it('applies pass-through classes to every part', async () => {
        const fixture = TestBed.createComponent(Host);
        fixture.componentInstance.pt = { root: { class: 'pt-root' }, canvas: { class: 'pt-canvas' } };
        await fixture.whenStable();
        fixture.detectChanges();
        await fixture.whenStable();
        const root: HTMLElement = fixture.nativeElement.querySelector('p-starry-sky');
        expect(root.classList.contains('pt-root')).toBe(true);
        expect(root.querySelector('.p-starrysky-canvas')!.classList.contains('pt-canvas')).toBe(true);
    });
});
