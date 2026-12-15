import { Component, provideZonelessChangeDetection } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it } from 'vitest';
import { Particles } from './particles';

@Component({
    standalone: true,
    imports: [Particles],
    template: `<p-particles [pt]="pt"><span class="inner">Hello</span></p-particles>`
})
class Host {
    pt: any = {};
}

describe('Particles component', () => {
    beforeEach(() => {
        TestBed.configureTestingModule({ providers: [provideZonelessChangeDetection()] });
    });

    it('renders the root with the p-particles class, hidden decoration and the projected content', async () => {
        const fixture = TestBed.createComponent(Host);
        await fixture.whenStable();
        const root: HTMLElement = fixture.nativeElement.querySelector('p-particles');
        expect(root.classList.contains('p-particles')).toBe(true);
        expect(root.querySelector('.p-particles-canvas')!.getAttribute('aria-hidden')).toBe('true');
        expect(root.querySelector('.inner')?.textContent).toBe('Hello');
    });

    it('applies pass-through classes to every part', async () => {
        const fixture = TestBed.createComponent(Host);
        fixture.componentInstance.pt = { root: { class: 'pt-root' }, canvas: { class: 'pt-canvas' } };
        await fixture.whenStable();
        fixture.detectChanges();
        await fixture.whenStable();
        const root: HTMLElement = fixture.nativeElement.querySelector('p-particles');
        expect(root.classList.contains('pt-root')).toBe(true);
        expect(root.querySelector('.p-particles-canvas')!.classList.contains('pt-canvas')).toBe(true);
    });
});
