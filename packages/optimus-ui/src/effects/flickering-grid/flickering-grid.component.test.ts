import { Component, provideZonelessChangeDetection } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it } from 'vitest';
import { FlickeringGrid } from './flickering-grid';

@Component({
    standalone: true,
    imports: [FlickeringGrid],
    template: `<p-flickering-grid [pt]="pt"><span class="inner">Hello</span></p-flickering-grid>`
})
class Host {
    pt: any = {};
}

describe('FlickeringGrid component', () => {
    beforeEach(() => {
        TestBed.configureTestingModule({ providers: [provideZonelessChangeDetection()] });
    });

    it('renders the root with the p-flickeringgrid class, hidden decoration and the projected content', async () => {
        const fixture = TestBed.createComponent(Host);
        await fixture.whenStable();
        const root: HTMLElement = fixture.nativeElement.querySelector('p-flickering-grid');
        expect(root.classList.contains('p-flickeringgrid')).toBe(true);
        expect(root.querySelector('.p-flickeringgrid-canvas')!.getAttribute('aria-hidden')).toBe('true');
        expect(root.querySelector('.inner')?.textContent).toBe('Hello');
    });

    it('applies pass-through classes to every part', async () => {
        const fixture = TestBed.createComponent(Host);
        fixture.componentInstance.pt = { root: { class: 'pt-root' }, canvas: { class: 'pt-canvas' } };
        await fixture.whenStable();
        fixture.detectChanges();
        await fixture.whenStable();
        const root: HTMLElement = fixture.nativeElement.querySelector('p-flickering-grid');
        expect(root.classList.contains('pt-root')).toBe(true);
        expect(root.querySelector('.p-flickeringgrid-canvas')!.classList.contains('pt-canvas')).toBe(true);
    });
});
