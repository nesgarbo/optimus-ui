import { Component, provideZonelessChangeDetection } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it } from 'vitest';
import { Dotpattern } from './dotpattern';

@Component({
    standalone: true,
    imports: [Dotpattern],
    template: `<p-dotpattern [pt]="pt"><span class="inner">Hello</span></p-dotpattern>`
})
class Host {
    pt: any = {};
}

describe('Dotpattern component', () => {
    beforeEach(() => {
        TestBed.configureTestingModule({ providers: [provideZonelessChangeDetection()] });
    });

    it('renders the root with the p-dotpattern class, hidden decoration and the projected content', async () => {
        const fixture = TestBed.createComponent(Host);
        await fixture.whenStable();
        const root: HTMLElement = fixture.nativeElement.querySelector('p-dotpattern');
        expect(root.classList.contains('p-dotpattern')).toBe(true);
        expect(root.querySelector('.p-dotpattern-bg')!.getAttribute('aria-hidden')).toBe('true');
        expect(root.querySelector('.inner')?.textContent).toBe('Hello');
    });

    it('applies pass-through classes to every part', async () => {
        const fixture = TestBed.createComponent(Host);
        fixture.componentInstance.pt = { root: { class: 'pt-root' }, pattern: { class: 'pt-pattern' } };
        await fixture.whenStable();
        fixture.detectChanges();
        await fixture.whenStable();
        const root: HTMLElement = fixture.nativeElement.querySelector('p-dotpattern');
        expect(root.classList.contains('pt-root')).toBe(true);
        expect(root.querySelector('.p-dotpattern-bg')!.classList.contains('pt-pattern')).toBe(true);
    });
});
