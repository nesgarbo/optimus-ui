import { Component, provideZonelessChangeDetection } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it } from 'vitest';
import { Spotlight } from './spotlight';

@Component({
    standalone: true,
    imports: [Spotlight],
    template: `<p-spotlight [pt]="pt"><span class="inner">Hello</span></p-spotlight>`
})
class Host {
    pt: any = {};
}

describe('Spotlight component', () => {
    beforeEach(() => {
        TestBed.configureTestingModule({ providers: [provideZonelessChangeDetection()] });
    });

    it('renders the root with the p-spotlight class, hidden decoration and the projected content', async () => {
        const fixture = TestBed.createComponent(Host);
        await fixture.whenStable();
        const root: HTMLElement = fixture.nativeElement.querySelector('p-spotlight');
        expect(root.classList.contains('p-spotlight')).toBe(true);
        expect(root.querySelector('.p-spotlight-light')!.getAttribute('aria-hidden')).toBe('true');
        expect(root.querySelector('.inner')?.textContent).toBe('Hello');
    });

    it('applies pass-through classes to every part', async () => {
        const fixture = TestBed.createComponent(Host);
        fixture.componentInstance.pt = { root: { class: 'pt-root' }, light: { class: 'pt-light' } };
        await fixture.whenStable();
        fixture.detectChanges();
        await fixture.whenStable();
        const root: HTMLElement = fixture.nativeElement.querySelector('p-spotlight');
        expect(root.classList.contains('pt-root')).toBe(true);
        expect(root.querySelector('.p-spotlight-light')!.classList.contains('pt-light')).toBe(true);
    });
});
