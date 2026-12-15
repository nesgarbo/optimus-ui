import { Component, provideZonelessChangeDetection } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it } from 'vitest';
import { Halo } from './halo';

@Component({
    standalone: true,
    imports: [Halo],
    template: `<p-halo [pt]="pt"><span class="inner">Hello</span></p-halo>`
})
class Host {
    pt: any = {};
}

describe('Halo component', () => {
    beforeEach(() => {
        TestBed.configureTestingModule({ providers: [provideZonelessChangeDetection()] });
    });

    it('renders the root with the p-halo class, hidden decoration and the projected content', async () => {
        const fixture = TestBed.createComponent(Host);
        await fixture.whenStable();
        const root: HTMLElement = fixture.nativeElement.querySelector('p-halo');
        expect(root.classList.contains('p-halo')).toBe(true);
        expect(root.querySelector('.p-halo-bg')!.getAttribute('aria-hidden')).toBe('true');
        expect(root.querySelector('.inner')?.textContent).toBe('Hello');
    });

    it('applies pass-through classes to every part', async () => {
        const fixture = TestBed.createComponent(Host);
        fixture.componentInstance.pt = { root: { class: 'pt-root' }, background: { class: 'pt-background' }, circle: { class: 'pt-circle' } };
        await fixture.whenStable();
        fixture.detectChanges();
        await fixture.whenStable();
        const root: HTMLElement = fixture.nativeElement.querySelector('p-halo');
        expect(root.classList.contains('pt-root')).toBe(true);
        expect(root.querySelector('.p-halo-bg')!.classList.contains('pt-background')).toBe(true);
        expect(root.querySelector('.p-halo-circle')!.classList.contains('pt-circle')).toBe(true);
    });
});
