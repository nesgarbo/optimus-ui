import { Component, provideZonelessChangeDetection } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it } from 'vitest';
import { Scrollbar } from './scrollbar';
import { scrollFromThumb, thumbMetrics } from './scrollbar-logic';

describe('scrollbar logic', () => {
    it('hides the thumb when content fits', () => {
        expect(thumbMetrics(200, 200, 0, 200).visible).toBe(false);
    });
    it('sizes the thumb proportionally and clamps to a minimum', () => {
        expect(thumbMetrics(100, 400, 0, 100).size).toBe(25);
        expect(thumbMetrics(100, 100000, 0, 100, 24).size).toBe(24);
    });
    it('positions the thumb at the ends', () => {
        expect(thumbMetrics(100, 400, 0, 100).offset).toBe(0);
        expect(thumbMetrics(100, 400, 300, 100).offset).toBe(75);
    });
    it('round trips offset and scroll position', () => {
        const m = thumbMetrics(100, 400, 150, 100);
        expect(scrollFromThumb(m.offset, m.size, 100, 100, 400)).toBeCloseTo(150);
    });
});

@Component({
    standalone: true,
    imports: [Scrollbar],
    template: `<p-scrollbar [pt]="pt" ariaLabel="Log" style="height: 100px"><div style="height: 1000px" class="inner">Long</div></p-scrollbar>`
})
class Host {
    pt: any = {};
}

describe('Scrollbar', () => {
    beforeEach(() => {
        TestBed.configureTestingModule({ providers: [provideZonelessChangeDetection()] });
    });

    it('renders root, viewport, content and (once measured) a hidden track with a thumb', async () => {
        const fixture = TestBed.createComponent(Host);
        document.body.appendChild(fixture.nativeElement);
        await fixture.whenStable();
        await new Promise((r) => setTimeout(r, 50));
        fixture.detectChanges();
        const root: HTMLElement = fixture.nativeElement.querySelector('p-scrollbar');
        expect(root.classList.contains('p-scrollbar')).toBe(true);
        const viewport = root.querySelector('.p-scrollbar-viewport')!;
        expect(viewport.getAttribute('aria-label')).toBe('Log');
        expect(viewport.querySelector('.p-scrollbar-content .inner')?.textContent).toBe('Long');
        expect(root.querySelector('.p-scrollbar-track')?.getAttribute('aria-hidden')).toBe('true');
        expect(root.querySelector('.p-scrollbar-track .p-scrollbar-thumb')).not.toBeNull();
        fixture.nativeElement.remove();
    });

    it('applies pass-through classes to root, viewport and content', async () => {
        const fixture = TestBed.createComponent(Host);
        fixture.componentInstance.pt = { root: { class: 'pt-root' }, viewport: { class: 'pt-viewport' }, content: { class: 'pt-content' } };
        await fixture.whenStable();
        fixture.detectChanges();
        await fixture.whenStable();
        const root: HTMLElement = fixture.nativeElement.querySelector('p-scrollbar');
        expect(root.classList.contains('pt-root')).toBe(true);
        expect(root.querySelector('.p-scrollbar-viewport')!.classList.contains('pt-viewport')).toBe(true);
        expect(root.querySelector('.p-scrollbar-content')!.classList.contains('pt-content')).toBe(true);
    });
});
