import { Component, provideZonelessChangeDetection } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it } from 'vitest';
import { GradientText } from './gradienttext';

@Component({
    standalone: true,
    imports: [GradientText],
    template: `<p-gradient-text text="Hello" [pt]="pt" />`
})
class Host {
    pt: any = {};
}

describe('GradientText', () => {
    beforeEach(() => {
        TestBed.configureTestingModule({ providers: [provideZonelessChangeDetection()] });
    });

    it('renders the root with the p-gradient-text class and keeps its text in the DOM', async () => {
        const fixture = TestBed.createComponent(Host);
        await fixture.whenStable();
        const root: HTMLElement = fixture.nativeElement.querySelector('p-gradient-text');
        expect(root.classList.contains('p-gradient-text')).toBe(true);
        expect(root.textContent?.trim().length).toBeGreaterThan(0);
    });

    it('applies pass-through classes to the root', async () => {
        const fixture = TestBed.createComponent(Host);
        fixture.componentInstance.pt = { root: { class: 'pt-root' } };
        await fixture.whenStable();
        fixture.detectChanges();
        await fixture.whenStable();
        const root: HTMLElement = fixture.nativeElement.querySelector('p-gradient-text');
        expect(root.classList.contains('pt-root')).toBe(true);
    });
});
