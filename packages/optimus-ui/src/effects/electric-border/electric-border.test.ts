import { Component, provideZonelessChangeDetection } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ElectricBorder } from './electric-border';

// Quiet stub: observers never fire.
class FakeObserver {
    observe() {}
    unobserve() {}
    disconnect() {}
}

@Component({
    standalone: true,
    imports: [ElectricBorder],
    template: `<p-electric-border [pt]="pt"><span class="inner">Hello</span></p-electric-border>`
})
class Host {
    pt: any = {};
}

describe('ElectricBorder', () => {
    beforeEach(() => {
        vi.stubGlobal('IntersectionObserver', FakeObserver);
        vi.stubGlobal('ResizeObserver', FakeObserver);
        TestBed.configureTestingModule({ providers: [provideZonelessChangeDetection()] });
    });

    afterEach(() => vi.unstubAllGlobals());

    it('renders the root with the p-electric-border class', async () => {
        const fixture = TestBed.createComponent(Host);
        await fixture.whenStable();
        const root: HTMLElement = fixture.nativeElement.querySelector('p-electric-border');
        expect(root.classList.contains('p-electric-border')).toBe(true);
        expect(root.querySelector('.p-electric-border-svg')!.getAttribute('aria-hidden')).toBe('true');
        expect(root.querySelector('.p-electric-border-content .inner')?.textContent).toBe('Hello');
    });

    it('applies pass-through classes', async () => {
        const fixture = TestBed.createComponent(Host);
        fixture.componentInstance.pt = { root: { class: 'pt-root' }, svg: { class: 'pt-svg' }, layers: { class: 'pt-layers' }, stroke: { class: 'pt-stroke' }, content: { class: 'pt-content' } };
        await fixture.whenStable();
        fixture.detectChanges();
        await fixture.whenStable();
        const root: HTMLElement = fixture.nativeElement.querySelector('p-electric-border');
        expect(root.classList.contains('pt-root')).toBe(true);
        expect(root.querySelector('.p-electric-border-svg')!.classList.contains('pt-svg')).toBe(true);
        expect(root.querySelector('.p-electric-border-layers')!.classList.contains('pt-layers')).toBe(true);
        expect(root.querySelector('.p-electric-border-stroke')!.classList.contains('pt-stroke')).toBe(true);
        expect(root.querySelector('.p-electric-border-content')!.classList.contains('pt-content')).toBe(true);
    });
});
