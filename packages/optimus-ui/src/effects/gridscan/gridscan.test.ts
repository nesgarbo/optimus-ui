import { Component, provideZonelessChangeDetection } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it } from 'vitest';
import { GridScan } from './gridscan';

@Component({
    standalone: true,
    imports: [GridScan],
    template: `<p-gridscan [pt]="pt"><span class="inner">Hello</span></p-gridscan>`
})
class Host {
    pt: any = {};
}

describe('GridScan', () => {
    beforeEach(() => {
        TestBed.configureTestingModule({ providers: [provideZonelessChangeDetection()] });
    });

    it('renders the root with the p-gridscan class and a hidden decorative part', async () => {
        const fixture = TestBed.createComponent(Host);
        await fixture.whenStable();
        const root: HTMLElement = fixture.nativeElement.querySelector('p-gridscan');
        expect(root.classList.contains('p-gridscan')).toBe(true);
        expect(root.querySelector('.p-gridscan-canvas')!.getAttribute('aria-hidden')).toBe('true');
        expect(root.querySelector('.p-gridscan-content .inner')?.textContent).toBe('Hello');
    });

    it('applies pass-through classes to every part', async () => {
        const fixture = TestBed.createComponent(Host);
        fixture.componentInstance.pt = { root: { class: 'pt-root' }, canvas: { class: 'pt-canvas' }, content: { class: 'pt-content' } };
        await fixture.whenStable();
        fixture.detectChanges();
        await fixture.whenStable();
        const root: HTMLElement = fixture.nativeElement.querySelector('p-gridscan');
        expect(root.classList.contains('pt-root')).toBe(true);
        expect(root.querySelector('.p-gridscan-canvas')!.classList.contains('pt-canvas')).toBe(true);
        expect(root.querySelector('.p-gridscan-content')!.classList.contains('pt-content')).toBe(true);
    });
});
