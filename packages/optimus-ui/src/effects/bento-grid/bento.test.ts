import { Component, provideZonelessChangeDetection } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it } from 'vitest';
import { BentoGrid, BentoItem } from './bento-grid';
import { defaultPattern, spanAt } from './bento-logic';

describe('bento logic', () => {
    it('builds default patterns', () => {
        expect(defaultPattern(3)).toEqual([1, 2, 2]);
        expect(defaultPattern(6)).toEqual([1, 2, 1, 2, 1, 2]);
    });
    it('resolves spans', () => {
        expect(spanAt(undefined, [1, 2], 3)).toBe(2);
        expect(spanAt(3, [1, 2], 0)).toBe(3);
        expect(spanAt(undefined, [], 0)).toBe(1);
        expect(spanAt(5, [], 0, 3)).toBe(3);
    });
});

@Component({
    standalone: true,
    imports: [BentoGrid, BentoItem],
    template: `<p-bento-grid [pt]="pt" [columns]="3">
        <p-bento-item [pt]="itemPt"
            ><div pBentoBg class="bg"></div>
            <span class="fg">Tile</span></p-bento-item
        >
    </p-bento-grid>`
})
class Host {
    pt: any = {};
    itemPt: any = {};
}

describe('BentoGrid', () => {
    beforeEach(() => {
        TestBed.configureTestingModule({ providers: [provideZonelessChangeDetection()] });
    });

    it('renders the grid and tiles with background and foreground layers', async () => {
        const fixture = TestBed.createComponent(Host);
        await fixture.whenStable();
        const root: HTMLElement = fixture.nativeElement.querySelector('p-bento-grid');
        expect(root.classList.contains('p-bento-grid')).toBe(true);
        const item = root.querySelector('p-bento-item')!;
        expect(item.classList.contains('p-bento-item')).toBe(true);
        expect(item.querySelector('.p-bento-bg .bg')).not.toBeNull();
        expect(item.querySelector('.p-bento-fg .fg')?.textContent).toBe('Tile');
    });

    it('applies pass-through classes to the grid and to its tiles', async () => {
        const fixture = TestBed.createComponent(Host);
        fixture.componentInstance.pt = { root: { class: 'pt-root' } };
        fixture.componentInstance.itemPt = { root: { class: 'pt-item' }, background: { class: 'pt-bg' }, foreground: { class: 'pt-fg' } };
        await fixture.whenStable();
        fixture.detectChanges();
        await fixture.whenStable();
        const root: HTMLElement = fixture.nativeElement.querySelector('p-bento-grid');
        expect(root.classList.contains('pt-root')).toBe(true);
        const item = root.querySelector('p-bento-item')!;
        expect(item.classList.contains('pt-item')).toBe(true);
        expect(item.querySelector('.p-bento-bg')!.classList.contains('pt-bg')).toBe(true);
        expect(item.querySelector('.p-bento-fg')!.classList.contains('pt-fg')).toBe(true);
    });
});
