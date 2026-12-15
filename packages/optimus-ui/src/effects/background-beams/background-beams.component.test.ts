import { Component, provideZonelessChangeDetection } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it } from 'vitest';
import { BackgroundBeams } from './background-beams';

@Component({
    standalone: true,
    imports: [BackgroundBeams],
    template: `<p-background-beams [pt]="pt"><span class="inner">Hello</span></p-background-beams>`
})
class Host {
    pt: any = {};
}

describe('BackgroundBeams component', () => {
    beforeEach(() => {
        TestBed.configureTestingModule({ providers: [provideZonelessChangeDetection()] });
    });

    it('renders the root with the p-backgroundbeams class, hidden decoration and the projected content', async () => {
        const fixture = TestBed.createComponent(Host);
        await fixture.whenStable();
        const root: HTMLElement = fixture.nativeElement.querySelector('p-background-beams');
        expect(root.classList.contains('p-backgroundbeams')).toBe(true);
        expect(root.querySelector('.p-backgroundbeams-bg')!.getAttribute('aria-hidden')).toBe('true');
        expect(root.querySelector('.inner')?.textContent).toBe('Hello');
    });

    it('applies pass-through classes to every part', async () => {
        const fixture = TestBed.createComponent(Host);
        fixture.componentInstance.pt = { root: { class: 'pt-root' }, background: { class: 'pt-background' }, svg: { class: 'pt-svg' }, path: { class: 'pt-path' } };
        await fixture.whenStable();
        fixture.detectChanges();
        await fixture.whenStable();
        const root: HTMLElement = fixture.nativeElement.querySelector('p-background-beams');
        expect(root.classList.contains('pt-root')).toBe(true);
        expect(root.querySelector('.p-backgroundbeams-bg')!.classList.contains('pt-background')).toBe(true);
        expect(root.querySelector('.p-backgroundbeams-svg')!.classList.contains('pt-svg')).toBe(true);
        expect(root.querySelector('.p-backgroundbeams-path')!.classList.contains('pt-path')).toBe(true);
    });
});
