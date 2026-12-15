import { Component, provideZonelessChangeDetection } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it } from 'vitest';
import { Meteors } from './meteors';

@Component({
    standalone: true,
    imports: [Meteors],
    template: `<p-meteors [pt]="pt"><span class="inner">Hello</span></p-meteors>`
})
class Host {
    pt: any = {};
}

describe('Meteors component', () => {
    beforeEach(() => {
        TestBed.configureTestingModule({ providers: [provideZonelessChangeDetection()] });
    });

    it('renders the root with the p-meteors class, hidden decoration and the projected content', async () => {
        const fixture = TestBed.createComponent(Host);
        await fixture.whenStable();
        const root: HTMLElement = fixture.nativeElement.querySelector('p-meteors');
        expect(root.classList.contains('p-meteors')).toBe(true);
        expect(root.querySelector('.p-meteors-field')!.getAttribute('aria-hidden')).toBe('true');
        expect(root.querySelector('.inner')?.textContent).toBe('Hello');
    });

    it('applies pass-through classes to every part', async () => {
        const fixture = TestBed.createComponent(Host);
        fixture.componentInstance.pt = { root: { class: 'pt-root' }, field: { class: 'pt-field' }, meteor: { class: 'pt-meteor' }, tail: { class: 'pt-tail' } };
        await fixture.whenStable();
        fixture.detectChanges();
        await fixture.whenStable();
        const root: HTMLElement = fixture.nativeElement.querySelector('p-meteors');
        expect(root.classList.contains('pt-root')).toBe(true);
        expect(root.querySelector('.p-meteors-field')!.classList.contains('pt-field')).toBe(true);
        expect(root.querySelector('.p-meteor')!.classList.contains('pt-meteor')).toBe(true);
        expect(root.querySelector('.p-meteor-tail')!.classList.contains('pt-tail')).toBe(true);
    });
});
