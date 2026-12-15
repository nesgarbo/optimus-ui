import { Component, provideZonelessChangeDetection } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it } from 'vitest';
import { ThemeToggle } from './theme-toggle';

@Component({
    standalone: true,
    imports: [ThemeToggle],
    template: `<p-theme-toggle [pt]="pt" [selector]="null" label="Switch theme" />`
})
class Host {
    pt: any = {};
}

describe('ThemeToggle', () => {
    beforeEach(() => {
        TestBed.configureTestingModule({ providers: [provideZonelessChangeDetection()] });
    });

    it('renders a switch button with an accessible name and a hidden icon', async () => {
        const fixture = TestBed.createComponent(Host);
        await fixture.whenStable();
        const root: HTMLElement = fixture.nativeElement.querySelector('p-theme-toggle');
        expect(root.classList.contains('p-theme-toggle')).toBe(true);
        const button = root.querySelector('button')!;
        expect(button.classList.contains('p-theme-toggle-button')).toBe(true);
        expect(button.getAttribute('role')).toBe('switch');
        expect(button.getAttribute('aria-label')).toBe('Switch theme');
        expect(root.querySelector('svg')!.getAttribute('aria-hidden')).toBe('true');
    });

    it('applies pass-through classes to root, button and icon', async () => {
        const fixture = TestBed.createComponent(Host);
        fixture.componentInstance.pt = { root: { class: 'pt-root' }, button: { class: 'pt-button' }, icon: { class: 'pt-icon' } };
        await fixture.whenStable();
        fixture.detectChanges();
        await fixture.whenStable();
        const root: HTMLElement = fixture.nativeElement.querySelector('p-theme-toggle');
        expect(root.classList.contains('pt-root')).toBe(true);
        expect(root.querySelector('button')!.classList.contains('pt-button')).toBe(true);
        expect(root.querySelector('svg')!.classList.contains('pt-icon')).toBe(true);
    });

    it('toggles the dark state and the dark class on click', async () => {
        // Without View Transitions the switch is instant.
        Object.defineProperty(document, 'startViewTransition', { value: undefined, configurable: true });
        const fixture = TestBed.createComponent(Host);
        await fixture.whenStable();
        const root: HTMLElement = fixture.nativeElement.querySelector('p-theme-toggle');
        root.querySelector('button')!.click();
        await fixture.whenStable();
        expect(root.querySelector('button')!.getAttribute('aria-checked')).toBe('true');
        expect(root.classList.contains('p-theme-toggle-dark')).toBe(true);
        delete (document as any).startViewTransition;
    });
});
