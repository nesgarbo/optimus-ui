import { Component, provideZonelessChangeDetection } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it } from 'vitest';
import { FaultyTerminal } from './faultyterminal';

@Component({
    standalone: true,
    imports: [FaultyTerminal],
    template: `<p-faulty-terminal [pt]="pt"><span class="inner">Hello</span></p-faulty-terminal>`
})
class Host {
    pt: any = {};
}

describe('FaultyTerminal', () => {
    beforeEach(() => {
        TestBed.configureTestingModule({ providers: [provideZonelessChangeDetection()] });
    });

    it('renders the root with the p-faulty-terminal class and a hidden decorative part', async () => {
        const fixture = TestBed.createComponent(Host);
        await fixture.whenStable();
        const root: HTMLElement = fixture.nativeElement.querySelector('p-faulty-terminal');
        expect(root.classList.contains('p-faulty-terminal')).toBe(true);
        expect(root.querySelector('.p-faulty-terminal-canvas')!.getAttribute('aria-hidden')).toBe('true');
        expect(root.querySelector('.p-faulty-terminal-content .inner')?.textContent).toBe('Hello');
    });

    it('applies pass-through classes to every part', async () => {
        const fixture = TestBed.createComponent(Host);
        fixture.componentInstance.pt = { root: { class: 'pt-root' }, canvas: { class: 'pt-canvas' }, content: { class: 'pt-content' } };
        await fixture.whenStable();
        fixture.detectChanges();
        await fixture.whenStable();
        const root: HTMLElement = fixture.nativeElement.querySelector('p-faulty-terminal');
        expect(root.classList.contains('pt-root')).toBe(true);
        expect(root.querySelector('.p-faulty-terminal-canvas')!.classList.contains('pt-canvas')).toBe(true);
        expect(root.querySelector('.p-faulty-terminal-content')!.classList.contains('pt-content')).toBe(true);
    });
});
