import { Component, provideZonelessChangeDetection } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it } from 'vitest';
import { SwapGrid, SwapItem } from './swap-grid';
import { hitTest, neighbour, normalizeOrder, swapOrder } from './swap-logic';

describe('swap logic', () => {
    it('normalizes the order', () => {
        expect(normalizeOrder(['a', 'b', 'c'], ['c', 'x', 'c'])).toEqual(['c', 'a', 'b']);
        expect(normalizeOrder(['a', 'b'], [])).toEqual(['a', 'b']);
    });
    it('swaps two ids without mutating', () => {
        const o = ['a', 'b', 'c'];
        expect(swapOrder(o, 'a', 'c')).toEqual(['c', 'b', 'a']);
        expect(o).toEqual(['a', 'b', 'c']);
        expect(swapOrder(o, 'a', 'zz')).toEqual(o);
    });
    it('finds neighbours and clamps', () => {
        const o = ['a', 'b', 'c'];
        expect(neighbour(o, 'b', 1)).toBe('c');
        expect(neighbour(o, 'c', 1)).toBe('c');
        expect(neighbour(o, 'a', -1)).toBe('a');
        expect(neighbour(o, 'q', 1)).toBeUndefined();
    });
    it('hit tests rects and skips the dragged one', () => {
        const rects = new Map([
            ['a', { left: 0, top: 0, right: 10, bottom: 10 }],
            ['b', { left: 10, top: 0, right: 20, bottom: 10 }]
        ]);
        expect(hitTest(rects, 12, 5, 'a')).toBe('b');
        expect(hitTest(rects, 5, 5, 'a')).toBeUndefined();
        expect(hitTest(rects, 50, 5, 'a')).toBeUndefined();
    });
});

@Component({
    standalone: true,
    imports: [SwapGrid, SwapItem],
    template: `<p-swap-grid [pt]="pt" [(order)]="order" [handle]="handle">
        @for (c of cards; track c) {
            <div [pSwapItem]="c" [pt]="itemPt"><span class="grip">::</span>{{ c }}</div>
        }
    </p-swap-grid>`
})
class Host {
    pt: any = {};
    itemPt: any = {};
    order: string[] = [];
    handle: string | null = null;
    cards = ['A', 'B', 'C'];
}

const key = (el: Element, k: string) => el.dispatchEvent(new KeyboardEvent('keydown', { key: k, bubbles: true, cancelable: true }));
const ids = (root: Element) => Array.from(root.querySelectorAll('.p-swap-item')).map((e) => e.textContent!.replace('::', ''));

describe('SwapGrid', () => {
    beforeEach(() => {
        TestBed.configureTestingModule({ providers: [provideZonelessChangeDetection()] });
    });

    it('renders the grid, a status live region and focusable cells', async () => {
        const fixture = TestBed.createComponent(Host);
        await fixture.whenStable();
        const root: HTMLElement = fixture.nativeElement.querySelector('p-swap-grid');
        expect(root.classList.contains('p-swap-grid')).toBe(true);
        expect(root.querySelector('.p-swap-sr')!.getAttribute('role')).toBe('status');
        const items = root.querySelectorAll('.p-swap-item');
        expect(items.length).toBe(3);
        expect(items[0].getAttribute('tabindex')).toBe('0');
    });

    it('applies pass-through classes to the grid, its status and its cells', async () => {
        const fixture = TestBed.createComponent(Host);
        fixture.componentInstance.pt = { root: { class: 'pt-root' }, status: { class: 'pt-status' } };
        fixture.componentInstance.itemPt = { root: { class: 'pt-item' } };
        await fixture.whenStable();
        fixture.detectChanges();
        await fixture.whenStable();
        const root: HTMLElement = fixture.nativeElement.querySelector('p-swap-grid');
        expect(root.classList.contains('pt-root')).toBe(true);
        expect(root.querySelector('.p-swap-sr')!.classList.contains('pt-status')).toBe(true);
        expect(root.querySelector('.p-swap-item')!.classList.contains('pt-item')).toBe(true);
    });

    it('keyboard move reorders the DOM so it follows the visual order and keeps focus', async () => {
        const fixture = TestBed.createComponent(Host);
        document.body.appendChild(fixture.nativeElement);
        await fixture.whenStable();
        const root: HTMLElement = fixture.nativeElement.querySelector('p-swap-grid');
        const a = root.querySelectorAll<HTMLElement>('.p-swap-item')[0];
        a.focus();
        key(a, ' ');
        key(a, 'ArrowRight');
        await fixture.whenStable();
        expect(ids(root)).toEqual(['B', 'A', 'C']);
        expect(a.classList.contains('p-swap-item-grabbed')).toBe(true);
        expect(document.activeElement).toBe(a);
        key(a, 'ArrowRight');
        await fixture.whenStable();
        expect(ids(root)).toEqual(['B', 'C', 'A']);
        expect(fixture.componentInstance.order).toEqual(['B', 'C', 'A']);
        fixture.nativeElement.remove();
    });

    it('leaves touch scrolling alone on cells and only locks it on the handle', async () => {
        const fixture = TestBed.createComponent(Host);
        fixture.componentInstance.handle = '.grip';
        document.body.appendChild(fixture.nativeElement);
        await fixture.whenStable();
        fixture.detectChanges();
        await fixture.whenStable();
        const item = fixture.nativeElement.querySelector('.p-swap-item') as HTMLElement;
        expect(getComputedStyle(item).touchAction).toBe('auto');
        expect((item.querySelector('.grip') as HTMLElement).style.touchAction).toBe('none');
        fixture.nativeElement.remove();
    });
});
