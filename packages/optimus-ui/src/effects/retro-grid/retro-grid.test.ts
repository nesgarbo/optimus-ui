import { Component, provideZonelessChangeDetection } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it } from 'vitest';
import { RetroGrid } from './retro-grid';

@Component({
    standalone: true,
    imports: [RetroGrid],
    template: `<p-retro-grid [pt]="pt"><span class="inner">Hello</span></p-retro-grid>`
})
class Host {
    pt: any = {};
}

describe('RetroGrid component', () => {
    beforeEach(() => {
        TestBed.configureTestingModule({ providers: [provideZonelessChangeDetection()] });
    });

    it('renders the root with the p-retrogrid class, hidden decoration and the projected content', async () => {
        const fixture = TestBed.createComponent(Host);
        await fixture.whenStable();
        const root: HTMLElement = fixture.nativeElement.querySelector('p-retro-grid');
        expect(root.classList.contains('p-retrogrid')).toBe(true);
        expect(root.querySelector('.p-retrogrid-stage')!.getAttribute('aria-hidden')).toBe('true');
        expect(root.querySelector('.inner')?.textContent).toBe('Hello');
    });

    it('applies pass-through classes to every part', async () => {
        const fixture = TestBed.createComponent(Host);
        fixture.componentInstance.pt = { root: { class: 'pt-root' }, stage: { class: 'pt-stage' }, plane: { class: 'pt-plane' }, lines: { class: 'pt-lines' }, fade: { class: 'pt-fade' } };
        await fixture.whenStable();
        fixture.detectChanges();
        await fixture.whenStable();
        const root: HTMLElement = fixture.nativeElement.querySelector('p-retro-grid');
        expect(root.classList.contains('pt-root')).toBe(true);
        expect(root.querySelector('.p-retrogrid-stage')!.classList.contains('pt-stage')).toBe(true);
        expect(root.querySelector('.p-retrogrid-plane')!.classList.contains('pt-plane')).toBe(true);
        expect(root.querySelector('.p-retrogrid-lines')!.classList.contains('pt-lines')).toBe(true);
        expect(root.querySelector('.p-retrogrid-fade')!.classList.contains('pt-fade')).toBe(true);
    });
});
