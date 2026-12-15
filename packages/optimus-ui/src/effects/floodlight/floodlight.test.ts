import { Component, provideZonelessChangeDetection } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it } from 'vitest';
import { Floodlight } from './floodlight';

@Component({
    standalone: true,
    imports: [Floodlight],
    template: `<p-floodlight [pt]="pt"><span class="inner">Hello</span></p-floodlight>`
})
class Host {
    pt: any = {};
}

describe('Floodlight', () => {
    beforeEach(() => {
        TestBed.configureTestingModule({ providers: [provideZonelessChangeDetection()] });
    });

    it('renders the root with the p-floodlight class and a hidden decorative part', async () => {
        const fixture = TestBed.createComponent(Host);
        await fixture.whenStable();
        const root: HTMLElement = fixture.nativeElement.querySelector('p-floodlight');
        expect(root.classList.contains('p-floodlight')).toBe(true);
        expect(root.querySelector('.p-floodlight-side')!.getAttribute('aria-hidden')).toBe('true');
    });

    it('applies pass-through classes to every part', async () => {
        const fixture = TestBed.createComponent(Host);
        fixture.componentInstance.pt = { root: { class: 'pt-root' }, side: { class: 'pt-side' }, beam: { class: 'pt-beam' } };
        await fixture.whenStable();
        fixture.detectChanges();
        await fixture.whenStable();
        const root: HTMLElement = fixture.nativeElement.querySelector('p-floodlight');
        expect(root.classList.contains('pt-root')).toBe(true);
        expect(root.querySelector('.p-floodlight-side')!.classList.contains('pt-side')).toBe(true);
        expect(root.querySelector('.p-floodlight-beam')!.classList.contains('pt-beam')).toBe(true);
    });
});
