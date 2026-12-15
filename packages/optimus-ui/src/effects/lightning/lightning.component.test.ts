import { Component, provideZonelessChangeDetection } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it } from 'vitest';
import { Lightning } from './lightning';

@Component({
    standalone: true,
    imports: [Lightning],
    template: `<p-lightning [pt]="pt"><span class="inner">Hello</span></p-lightning>`
})
class Host {
    pt: any = {};
}

describe('Lightning', () => {
    beforeEach(() => {
        TestBed.configureTestingModule({ providers: [provideZonelessChangeDetection()] });
    });

    it('renders the root with the p-lightning class and a hidden decorative part', async () => {
        const fixture = TestBed.createComponent(Host);
        await fixture.whenStable();
        const root: HTMLElement = fixture.nativeElement.querySelector('p-lightning');
        expect(root.classList.contains('p-lightning')).toBe(true);
        expect(root.querySelector('.p-lightning-canvas')!.getAttribute('aria-hidden')).toBe('true');
    });

    it('applies pass-through classes to every part', async () => {
        const fixture = TestBed.createComponent(Host);
        fixture.componentInstance.pt = { root: { class: 'pt-root' }, canvas: { class: 'pt-canvas' } };
        await fixture.whenStable();
        fixture.detectChanges();
        await fixture.whenStable();
        const root: HTMLElement = fixture.nativeElement.querySelector('p-lightning');
        expect(root.classList.contains('pt-root')).toBe(true);
        expect(root.querySelector('.p-lightning-canvas')!.classList.contains('pt-canvas')).toBe(true);
    });
});
