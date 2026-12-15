import { Component, provideZonelessChangeDetection } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { DottedMap } from './dotted-map';

// Quiet stub: observers never fire.
class FakeObserver {
    observe() {}
    unobserve() {}
    disconnect() {}
}

@Component({
    standalone: true,
    imports: [DottedMap],
    template: `<p-dotted-map [pt]="pt"></p-dotted-map>`
})
class Host {
    pt: any = {};
}

describe('DottedMap', () => {
    beforeEach(() => {
        vi.stubGlobal('IntersectionObserver', FakeObserver);
        vi.stubGlobal('ResizeObserver', FakeObserver);
        TestBed.configureTestingModule({ providers: [provideZonelessChangeDetection()] });
    });

    afterEach(() => vi.unstubAllGlobals());

    it('renders the root with the p-dotted-map class', async () => {
        const fixture = TestBed.createComponent(Host);
        await fixture.whenStable();
        const root: HTMLElement = fixture.nativeElement.querySelector('p-dotted-map');
        expect(root.classList.contains('p-dotted-map')).toBe(true);
        expect(root.querySelector('canvas')!.getAttribute('role')).toBe('img');
    });

    it('applies pass-through classes', async () => {
        const fixture = TestBed.createComponent(Host);
        fixture.componentInstance.pt = { root: { class: 'pt-root' }, canvas: { class: 'pt-canvas' } };
        await fixture.whenStable();
        fixture.detectChanges();
        await fixture.whenStable();
        const root: HTMLElement = fixture.nativeElement.querySelector('p-dotted-map');
        expect(root.classList.contains('pt-root')).toBe(true);
        expect(root.querySelector('canvas')!.classList.contains('pt-canvas')).toBe(true);
    });
});
