import { Component, provideZonelessChangeDetection } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it } from 'vitest';
import { Highlighter } from './highlighter';

@Component({
    standalone: true,
    imports: [Highlighter],
    template: `<p-highlighter action="box" [pt]="pt">Hello</p-highlighter>`
})
class Host {
    pt: any = {};
}

describe('Highlighter', () => {
    beforeEach(() => {
        TestBed.configureTestingModule({ providers: [provideZonelessChangeDetection()] });
    });

    it('renders the root with the p-highlighter class and keeps its text in the DOM', async () => {
        const fixture = TestBed.createComponent(Host);
        await fixture.whenStable();
        const root: HTMLElement = fixture.nativeElement.querySelector('p-highlighter');
        expect(root.classList.contains('p-highlighter')).toBe(true);
        expect(root.textContent?.trim().length).toBeGreaterThan(0);
        expect(root.querySelector('.p-highlighter-svg')).not.toBeNull();
        expect(root.querySelector('.p-highlighter-path')).not.toBeNull();
    });

    it('applies pass-through classes to the root and its parts', async () => {
        const fixture = TestBed.createComponent(Host);
        fixture.componentInstance.pt = { root: { class: 'pt-root' }, svg: { class: 'pt-svg' }, path: { class: 'pt-path' } };
        await fixture.whenStable();
        fixture.detectChanges();
        await fixture.whenStable();
        const root: HTMLElement = fixture.nativeElement.querySelector('p-highlighter');
        expect(root.classList.contains('pt-root')).toBe(true);
        expect(root.querySelector('.p-highlighter-svg')!.classList.contains('pt-svg')).toBe(true);
        expect(root.querySelector('.p-highlighter-path')!.classList.contains('pt-path')).toBe(true);
    });
});
