import { Component, provideZonelessChangeDetection } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it } from 'vitest';
import { Lamp } from './lamp';

@Component({
    standalone: true,
    imports: [Lamp],
    template: `<p-lamp [pt]="pt"><span class="inner">Hello</span></p-lamp>`
})
class Host {
    pt: any = {};
}

describe('Lamp component', () => {
    beforeEach(() => {
        TestBed.configureTestingModule({ providers: [provideZonelessChangeDetection()] });
    });

    it('renders the root with the p-lamp class, hidden decoration and the projected content', async () => {
        const fixture = TestBed.createComponent(Host);
        await fixture.whenStable();
        const root: HTMLElement = fixture.nativeElement.querySelector('p-lamp');
        expect(root.classList.contains('p-lamp')).toBe(true);
        expect(root.querySelector('.p-lamp-cone')!.getAttribute('aria-hidden')).toBe('true');
        expect(root.querySelector('.p-lamp-bottom')!.getAttribute('aria-hidden')).toBe('true');
        expect(root.querySelector('.p-lamp-glow-big')!.getAttribute('aria-hidden')).toBe('true');
        expect(root.querySelector('.p-lamp-glow-small')!.getAttribute('aria-hidden')).toBe('true');
        expect(root.querySelector('.p-lamp-line')!.getAttribute('aria-hidden')).toBe('true');
        expect(root.querySelector('.p-lamp-top')!.getAttribute('aria-hidden')).toBe('true');
        expect(root.querySelector('.inner')?.textContent).toBe('Hello');
    });

    it('applies pass-through classes to every part', async () => {
        const fixture = TestBed.createComponent(Host);
        fixture.componentInstance.pt = {
            root: { class: 'pt-root' },
            cone: { class: 'pt-cone' },
            inner: { class: 'pt-inner' },
            outer: { class: 'pt-outer' },
            bottom: { class: 'pt-bottom' },
            glowLarge: { class: 'pt-glowLarge' },
            glowSmall: { class: 'pt-glowSmall' },
            line: { class: 'pt-line' },
            top: { class: 'pt-top' }
        };
        await fixture.whenStable();
        fixture.detectChanges();
        await fixture.whenStable();
        const root: HTMLElement = fixture.nativeElement.querySelector('p-lamp');
        expect(root.classList.contains('pt-root')).toBe(true);
        expect(root.querySelector('.p-lamp-cone')!.classList.contains('pt-cone')).toBe(true);
        expect(root.querySelector('.p-lamp-inner')!.classList.contains('pt-inner')).toBe(true);
        expect(root.querySelector('.p-lamp-outer')!.classList.contains('pt-outer')).toBe(true);
        expect(root.querySelector('.p-lamp-bottom')!.classList.contains('pt-bottom')).toBe(true);
        expect(root.querySelector('.p-lamp-glow-big')!.classList.contains('pt-glowLarge')).toBe(true);
        expect(root.querySelector('.p-lamp-glow-small')!.classList.contains('pt-glowSmall')).toBe(true);
        expect(root.querySelector('.p-lamp-line')!.classList.contains('pt-line')).toBe(true);
        expect(root.querySelector('.p-lamp-top')!.classList.contains('pt-top')).toBe(true);
    });
});
