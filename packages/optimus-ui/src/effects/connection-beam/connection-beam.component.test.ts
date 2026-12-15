import { Component, provideZonelessChangeDetection } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ConnectionBeam } from './connection-beam';

// jsdom has no IntersectionObserver or ResizeObserver.
class FakeObserver {
    observe() {}
    unobserve() {}
    disconnect() {}
}

@Component({
    standalone: true,
    imports: [ConnectionBeam],
    template: `<p-connection-beam [pt]="pt"><span class="inner">Hello</span></p-connection-beam>`
})
class Host {
    pt: any = {};
}

describe('ConnectionBeam', () => {
    beforeEach(() => {
        vi.stubGlobal('IntersectionObserver', FakeObserver);
        vi.stubGlobal('ResizeObserver', FakeObserver);
        TestBed.configureTestingModule({ providers: [provideZonelessChangeDetection()] });
    });

    afterEach(() => vi.unstubAllGlobals());

    it('renders the root with the p-connection-beam class and a hidden svg with two paths', async () => {
        const fixture = TestBed.createComponent(Host);
        await fixture.whenStable();
        const root: HTMLElement = fixture.nativeElement.querySelector('p-connection-beam');
        expect(root.classList.contains('p-connection-beam')).toBe(true);
        const svg = root.querySelector('svg')!;
        expect(svg.getAttribute('aria-hidden')).toBe('true');
        expect(svg.querySelector('.p-connection-beam-path')).not.toBeNull();
        expect(svg.querySelector('.p-connection-beam-beam')).not.toBeNull();
        expect(root.querySelector('.inner')?.textContent).toBe('Hello');
    });

    it('applies pass-through classes to root, svg and paths', async () => {
        const fixture = TestBed.createComponent(Host);
        fixture.componentInstance.pt = { root: { class: 'pt-root' }, svg: { class: 'pt-svg' }, path: { class: 'pt-path' }, beam: { class: 'pt-beam' } };
        await fixture.whenStable();
        fixture.detectChanges();
        await fixture.whenStable();
        const root: HTMLElement = fixture.nativeElement.querySelector('p-connection-beam');
        expect(root.classList.contains('pt-root')).toBe(true);
        expect(root.querySelector('svg')!.classList.contains('pt-svg')).toBe(true);
        expect(root.querySelector('.p-connection-beam-path')!.classList.contains('pt-path')).toBe(true);
        expect(root.querySelector('.p-connection-beam-beam')!.classList.contains('pt-beam')).toBe(true);
    });
});
