import { Component, provideZonelessChangeDetection } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it } from 'vitest';
import { Lightfall } from './lightfall';

@Component({
    standalone: true,
    imports: [Lightfall],
    template: `<p-lightfall [pt]="pt"><span class="inner">Hello</span></p-lightfall>`
})
class Host {
    pt: any = {};
}

describe('Lightfall', () => {
    beforeEach(() => {
        TestBed.configureTestingModule({ providers: [provideZonelessChangeDetection()] });
    });

    it('renders the root with the p-lightfall class and a hidden decorative part', async () => {
        const fixture = TestBed.createComponent(Host);
        await fixture.whenStable();
        const root: HTMLElement = fixture.nativeElement.querySelector('p-lightfall');
        expect(root.classList.contains('p-lightfall')).toBe(true);
        expect(root.querySelector('.p-lightfall-canvas')!.getAttribute('aria-hidden')).toBe('true');
    });

    it('applies pass-through classes to every part', async () => {
        const fixture = TestBed.createComponent(Host);
        fixture.componentInstance.pt = { root: { class: 'pt-root' }, canvas: { class: 'pt-canvas' } };
        await fixture.whenStable();
        fixture.detectChanges();
        await fixture.whenStable();
        const root: HTMLElement = fixture.nativeElement.querySelector('p-lightfall');
        expect(root.classList.contains('pt-root')).toBe(true);
        expect(root.querySelector('.p-lightfall-canvas')!.classList.contains('pt-canvas')).toBe(true);
    });
});
