import { Component, provideZonelessChangeDetection } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it } from 'vitest';
import { Gridpattern } from './gridpattern';

@Component({
    standalone: true,
    imports: [Gridpattern],
    template: `<p-gridpattern [pt]="pt"><span class="inner">Hello</span></p-gridpattern>`
})
class Host {
    pt: any = {};
}

describe('Gridpattern component', () => {
    beforeEach(() => {
        TestBed.configureTestingModule({ providers: [provideZonelessChangeDetection()] });
    });

    it('renders the root with the p-gridpattern class, hidden decoration and the projected content', async () => {
        const fixture = TestBed.createComponent(Host);
        await fixture.whenStable();
        const root: HTMLElement = fixture.nativeElement.querySelector('p-gridpattern');
        expect(root.classList.contains('p-gridpattern')).toBe(true);
        expect(root.querySelector('.p-gridpattern-bg')!.getAttribute('aria-hidden')).toBe('true');
        expect(root.querySelector('.inner')?.textContent).toBe('Hello');
    });

    it('applies pass-through classes to every part', async () => {
        const fixture = TestBed.createComponent(Host);
        fixture.componentInstance.pt = { root: { class: 'pt-root' }, pattern: { class: 'pt-pattern' }, fade: { class: 'pt-fade' } };
        await fixture.whenStable();
        fixture.detectChanges();
        await fixture.whenStable();
        const root: HTMLElement = fixture.nativeElement.querySelector('p-gridpattern');
        expect(root.classList.contains('pt-root')).toBe(true);
        expect(root.querySelector('.p-gridpattern-bg')!.classList.contains('pt-pattern')).toBe(true);
        expect(root.querySelector('.p-gridpattern-fade')!.classList.contains('pt-fade')).toBe(true);
    });
});
