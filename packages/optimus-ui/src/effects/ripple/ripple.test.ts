import { Component, provideZonelessChangeDetection } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it } from 'vitest';
import { RippleEffect } from './ripple';

@Component({
    standalone: true,
    imports: [RippleEffect],
    template: `<p-ripple [pt]="pt"><span class="inner">Hello</span></p-ripple>`
})
class Host {
    pt: any = {};
}

describe('RippleEffect component', () => {
    beforeEach(() => {
        TestBed.configureTestingModule({ providers: [provideZonelessChangeDetection()] });
    });

    it('renders the root with the p-rippleeffect class, hidden decoration and the projected content', async () => {
        const fixture = TestBed.createComponent(Host);
        await fixture.whenStable();
        const root: HTMLElement = fixture.nativeElement.querySelector('p-ripple');
        expect(root.classList.contains('p-rippleeffect')).toBe(true);
        expect(root.querySelector('.p-rippleeffect-rings')!.getAttribute('aria-hidden')).toBe('true');
        expect(root.querySelector('.inner')?.textContent).toBe('Hello');
    });

    it('applies pass-through classes to every part', async () => {
        const fixture = TestBed.createComponent(Host);
        fixture.componentInstance.pt = { root: { class: 'pt-root' }, rings: { class: 'pt-rings' }, ring: { class: 'pt-ring' } };
        await fixture.whenStable();
        fixture.detectChanges();
        await fixture.whenStable();
        const root: HTMLElement = fixture.nativeElement.querySelector('p-ripple');
        expect(root.classList.contains('pt-root')).toBe(true);
        expect(root.querySelector('.p-rippleeffect-rings')!.classList.contains('pt-rings')).toBe(true);
        expect(root.querySelector('.p-rippleeffect-ring')!.classList.contains('pt-ring')).toBe(true);
    });
});
