import { Component, provideZonelessChangeDetection } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ShineBorder } from './shine-border';

// Quiet stub: observers never fire.
class FakeObserver {
    observe() {}
    unobserve() {}
    disconnect() {}
}

@Component({
    standalone: true,
    imports: [ShineBorder],
    template: `<p-shine-border [pt]="pt"><span class="inner">Hello</span></p-shine-border>`
})
class Host {
    pt: any = {};
}

describe('ShineBorder', () => {
    beforeEach(() => {
        vi.stubGlobal('IntersectionObserver', FakeObserver);
        vi.stubGlobal('ResizeObserver', FakeObserver);
        TestBed.configureTestingModule({ providers: [provideZonelessChangeDetection()] });
    });

    afterEach(() => vi.unstubAllGlobals());

    it('renders the root with the p-shine-border class', async () => {
        const fixture = TestBed.createComponent(Host);
        await fixture.whenStable();
        const root: HTMLElement = fixture.nativeElement.querySelector('p-shine-border');
        expect(root.classList.contains('p-shine-border')).toBe(true);
        expect(root.querySelector('.inner')?.textContent).toBe('Hello');
    });

    it('applies pass-through classes', async () => {
        const fixture = TestBed.createComponent(Host);
        fixture.componentInstance.pt = { root: { class: 'pt-root' } };
        await fixture.whenStable();
        fixture.detectChanges();
        await fixture.whenStable();
        const root: HTMLElement = fixture.nativeElement.querySelector('p-shine-border');
        expect(root.classList.contains('pt-root')).toBe(true);
    });
});
