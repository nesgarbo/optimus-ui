import { Component, provideZonelessChangeDetection } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it } from 'vitest';
import { LavaLamp } from './lavalamp';

@Component({
    standalone: true,
    imports: [LavaLamp],
    template: `<p-lava-lamp [pt]="pt"><span class="inner">Hello</span></p-lava-lamp>`
})
class Host {
    pt: any = {};
}

describe('LavaLamp', () => {
    beforeEach(() => {
        TestBed.configureTestingModule({ providers: [provideZonelessChangeDetection()] });
    });

    it('renders the root with the p-lava-lamp class and a hidden decorative part', async () => {
        const fixture = TestBed.createComponent(Host);
        await fixture.whenStable();
        const root: HTMLElement = fixture.nativeElement.querySelector('p-lava-lamp');
        expect(root.classList.contains('p-lava-lamp')).toBe(true);
        expect(root.querySelector('.p-lava-lamp-canvas')!.getAttribute('aria-hidden')).toBe('true');
    });

    it('applies pass-through classes to every part', async () => {
        const fixture = TestBed.createComponent(Host);
        fixture.componentInstance.pt = { root: { class: 'pt-root' }, canvas: { class: 'pt-canvas' } };
        await fixture.whenStable();
        fixture.detectChanges();
        await fixture.whenStable();
        const root: HTMLElement = fixture.nativeElement.querySelector('p-lava-lamp');
        expect(root.classList.contains('pt-root')).toBe(true);
        expect(root.querySelector('.p-lava-lamp-canvas')!.classList.contains('pt-canvas')).toBe(true);
    });
});
