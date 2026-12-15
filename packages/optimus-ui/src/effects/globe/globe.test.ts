import { Component, provideZonelessChangeDetection } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { Globe } from './globe';

// Quiet stub: observers never fire.
class FakeObserver {
    observe() {}
    unobserve() {}
    disconnect() {}
}

@Component({
    standalone: true,
    imports: [Globe],
    template: `<p-globe [pt]="pt"></p-globe>`
})
class Host {
    pt: any = {};
}

describe('Globe', () => {
    beforeEach(() => {
        vi.stubGlobal('IntersectionObserver', FakeObserver);
        vi.stubGlobal('ResizeObserver', FakeObserver);
        TestBed.configureTestingModule({ providers: [provideZonelessChangeDetection()] });
    });

    afterEach(() => vi.unstubAllGlobals());

    it('renders the root with the p-globe class', async () => {
        const fixture = TestBed.createComponent(Host);
        await fixture.whenStable();
        const root: HTMLElement = fixture.nativeElement.querySelector('p-globe');
        expect(root.classList.contains('p-globe')).toBe(true);
        expect(root.querySelector('canvas')!.getAttribute('role')).toBe('img');
    });

    it('applies pass-through classes', async () => {
        const fixture = TestBed.createComponent(Host);
        fixture.componentInstance.pt = { root: { class: 'pt-root' }, canvas: { class: 'pt-canvas' } };
        await fixture.whenStable();
        fixture.detectChanges();
        await fixture.whenStable();
        const root: HTMLElement = fixture.nativeElement.querySelector('p-globe');
        expect(root.classList.contains('pt-root')).toBe(true);
        expect(root.querySelector('canvas')!.classList.contains('pt-canvas')).toBe(true);
    });
});
