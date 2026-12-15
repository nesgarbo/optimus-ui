import { Component, provideZonelessChangeDetection } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ThreeGlobe } from './three-globe';

// Quiet stub: observers never fire.
class FakeObserver {
    observe() {}
    unobserve() {}
    disconnect() {}
}

@Component({
    standalone: true,
    imports: [ThreeGlobe],
    template: `<p-three-globe [pt]="pt"></p-three-globe>`
})
class Host {
    pt: any = {};
}

describe('ThreeGlobe', () => {
    beforeEach(() => {
        vi.stubGlobal('IntersectionObserver', FakeObserver);
        vi.stubGlobal('ResizeObserver', FakeObserver);
        TestBed.configureTestingModule({ providers: [provideZonelessChangeDetection()] });
    });

    afterEach(() => vi.unstubAllGlobals());

    it('renders the root with the p-three-globe class', async () => {
        const fixture = TestBed.createComponent(Host);
        await fixture.whenStable();
        const root: HTMLElement = fixture.nativeElement.querySelector('p-three-globe');
        expect(root.classList.contains('p-three-globe')).toBe(true);
        expect(root.querySelector('canvas')!.getAttribute('role')).toBe('img');
    });

    it('applies pass-through classes', async () => {
        const fixture = TestBed.createComponent(Host);
        fixture.componentInstance.pt = { root: { class: 'pt-root' }, canvas: { class: 'pt-canvas' } };
        await fixture.whenStable();
        fixture.detectChanges();
        await fixture.whenStable();
        const root: HTMLElement = fixture.nativeElement.querySelector('p-three-globe');
        expect(root.classList.contains('pt-root')).toBe(true);
        expect(root.querySelector('canvas')!.classList.contains('pt-canvas')).toBe(true);
    });
});
