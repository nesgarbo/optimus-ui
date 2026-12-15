import { Component, provideZonelessChangeDetection } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it } from 'vitest';
import { LightRays } from './lightrays';

@Component({
    standalone: true,
    imports: [LightRays],
    template: `<p-light-rays [pt]="pt"><span class="inner">Hello</span></p-light-rays>`
})
class Host {
    pt: any = {};
}

describe('LightRays', () => {
    beforeEach(() => {
        TestBed.configureTestingModule({ providers: [provideZonelessChangeDetection()] });
    });

    it('renders the root with the p-light-rays class and a hidden decorative part', async () => {
        const fixture = TestBed.createComponent(Host);
        await fixture.whenStable();
        const root: HTMLElement = fixture.nativeElement.querySelector('p-light-rays');
        expect(root.classList.contains('p-light-rays')).toBe(true);
        expect(root.querySelector('.p-light-rays-canvas')!.getAttribute('aria-hidden')).toBe('true');
        expect(root.querySelector('.p-light-rays-content .inner')?.textContent).toBe('Hello');
    });

    it('applies pass-through classes to every part', async () => {
        const fixture = TestBed.createComponent(Host);
        fixture.componentInstance.pt = { root: { class: 'pt-root' }, canvas: { class: 'pt-canvas' }, content: { class: 'pt-content' } };
        await fixture.whenStable();
        fixture.detectChanges();
        await fixture.whenStable();
        const root: HTMLElement = fixture.nativeElement.querySelector('p-light-rays');
        expect(root.classList.contains('pt-root')).toBe(true);
        expect(root.querySelector('.p-light-rays-canvas')!.classList.contains('pt-canvas')).toBe(true);
        expect(root.querySelector('.p-light-rays-content')!.classList.contains('pt-content')).toBe(true);
    });
});
