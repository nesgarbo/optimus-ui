import { Component, provideZonelessChangeDetection } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it } from 'vitest';
import { Vortex } from './vortex';

@Component({
    standalone: true,
    imports: [Vortex],
    template: `<p-vortex [pt]="pt"><span class="inner">Hello</span></p-vortex>`
})
class Host {
    pt: any = {};
}

describe('Vortex', () => {
    beforeEach(() => {
        TestBed.configureTestingModule({ providers: [provideZonelessChangeDetection()] });
    });

    it('renders the root with the p-vortex class and a hidden decorative part', async () => {
        const fixture = TestBed.createComponent(Host);
        await fixture.whenStable();
        const root: HTMLElement = fixture.nativeElement.querySelector('p-vortex');
        expect(root.classList.contains('p-vortex')).toBe(true);
        expect(root.querySelector('.p-vortex-background')!.getAttribute('aria-hidden')).toBe('true');
        expect(root.querySelector('.p-vortex-content .inner')?.textContent).toBe('Hello');
    });

    it('applies pass-through classes to every part', async () => {
        const fixture = TestBed.createComponent(Host);
        fixture.componentInstance.pt = { root: { class: 'pt-root' }, background: { class: 'pt-background' }, svg: { class: 'pt-svg' }, wave: { class: 'pt-wave' }, content: { class: 'pt-content' } };
        await fixture.whenStable();
        fixture.detectChanges();
        await fixture.whenStable();
        const root: HTMLElement = fixture.nativeElement.querySelector('p-vortex');
        expect(root.classList.contains('pt-root')).toBe(true);
        expect(root.querySelector('.p-vortex-background')!.classList.contains('pt-background')).toBe(true);
        expect(root.querySelector('.p-vortex-svg')!.classList.contains('pt-svg')).toBe(true);
        expect(root.querySelector('.p-vortex-wave')!.classList.contains('pt-wave')).toBe(true);
        expect(root.querySelector('.p-vortex-content')!.classList.contains('pt-content')).toBe(true);
    });
});
