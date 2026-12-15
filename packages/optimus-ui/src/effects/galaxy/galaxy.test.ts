import { Component, provideZonelessChangeDetection } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it } from 'vitest';
import { Galaxy } from './galaxy';

@Component({
    standalone: true,
    imports: [Galaxy],
    template: `<p-galaxy [pt]="pt"><span class="inner">Hello</span></p-galaxy>`
})
class Host {
    pt: any = {};
}

describe('Galaxy', () => {
    beforeEach(() => {
        TestBed.configureTestingModule({ providers: [provideZonelessChangeDetection()] });
    });

    it('renders the root with the p-galaxy class and a hidden decorative part', async () => {
        const fixture = TestBed.createComponent(Host);
        await fixture.whenStable();
        const root: HTMLElement = fixture.nativeElement.querySelector('p-galaxy');
        expect(root.classList.contains('p-galaxy')).toBe(true);
        expect(root.querySelector('.p-galaxy-canvas')!.getAttribute('aria-hidden')).toBe('true');
    });

    it('applies pass-through classes to every part', async () => {
        const fixture = TestBed.createComponent(Host);
        fixture.componentInstance.pt = { root: { class: 'pt-root' }, canvas: { class: 'pt-canvas' } };
        await fixture.whenStable();
        fixture.detectChanges();
        await fixture.whenStable();
        const root: HTMLElement = fixture.nativeElement.querySelector('p-galaxy');
        expect(root.classList.contains('pt-root')).toBe(true);
        expect(root.querySelector('.p-galaxy-canvas')!.classList.contains('pt-canvas')).toBe(true);
    });
});
