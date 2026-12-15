import { Component, provideZonelessChangeDetection } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it } from 'vitest';
import { Orb } from './orb';

@Component({
    standalone: true,
    imports: [Orb],
    template: `<p-orb [pt]="pt"><span class="inner">Hello</span></p-orb>`
})
class Host {
    pt: any = {};
}

describe('Orb', () => {
    beforeEach(() => {
        TestBed.configureTestingModule({ providers: [provideZonelessChangeDetection()] });
    });

    it('renders the root with the p-orb class and a hidden decorative part', async () => {
        const fixture = TestBed.createComponent(Host);
        await fixture.whenStable();
        const root: HTMLElement = fixture.nativeElement.querySelector('p-orb');
        expect(root.classList.contains('p-orb')).toBe(true);
        expect(root.querySelector('.p-orb-canvas')!.getAttribute('aria-hidden')).toBe('true');
    });

    it('applies pass-through classes to every part', async () => {
        const fixture = TestBed.createComponent(Host);
        fixture.componentInstance.pt = { root: { class: 'pt-root' }, canvas: { class: 'pt-canvas' } };
        await fixture.whenStable();
        fixture.detectChanges();
        await fixture.whenStable();
        const root: HTMLElement = fixture.nativeElement.querySelector('p-orb');
        expect(root.classList.contains('pt-root')).toBe(true);
        expect(root.querySelector('.p-orb-canvas')!.classList.contains('pt-canvas')).toBe(true);
    });
});
