import { Component, provideZonelessChangeDetection } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it } from 'vitest';
import { Aurora } from './aurora';

@Component({
    standalone: true,
    imports: [Aurora],
    template: `<p-aurora [pt]="pt"><span class="inner">Hello</span></p-aurora>`
})
class Host {
    pt: any = {};
}

describe('Aurora', () => {
    beforeEach(() => {
        TestBed.configureTestingModule({ providers: [provideZonelessChangeDetection()] });
    });

    it('renders the root with the p-aurora class, a hidden canvas and the projected content', async () => {
        const fixture = TestBed.createComponent(Host);
        await fixture.whenStable();
        const root: HTMLElement = fixture.nativeElement.querySelector('p-aurora');
        expect(root.classList.contains('p-aurora')).toBe(true);
        const canvas = root.querySelector('canvas')!;
        expect(canvas.classList.contains('p-aurora-canvas')).toBe(true);
        expect(canvas.getAttribute('aria-hidden')).toBe('true');
        expect(root.querySelector('.p-aurora-content .inner')?.textContent).toBe('Hello');
    });

    it('applies pass-through classes to root, canvas and content', async () => {
        const fixture = TestBed.createComponent(Host);
        fixture.componentInstance.pt = { root: { class: 'pt-root' }, canvas: { class: 'pt-canvas' }, content: { class: 'pt-content' } };
        await fixture.whenStable();
        fixture.detectChanges();
        await fixture.whenStable();
        const root: HTMLElement = fixture.nativeElement.querySelector('p-aurora');
        expect(root.classList.contains('pt-root')).toBe(true);
        expect(root.querySelector('canvas')!.classList.contains('pt-canvas')).toBe(true);
        expect(root.querySelector('.p-aurora-content')!.classList.contains('pt-content')).toBe(true);
    });
});
