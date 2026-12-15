import { Component, provideZonelessChangeDetection } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it } from 'vitest';
import { Marquee, MarqueeItem } from './marquee';
import { dragToTime, wrapTime } from './marquee-logic';

@Component({
    standalone: true,
    imports: [Marquee, MarqueeItem],
    template: `<p-marquee [pt]="pt" [vertical]="true" ariaLabel="Logos"
        ><ng-template pMarqueeItem><span class="inner">A</span></ng-template></p-marquee
    >`
})
class Host {
    pt: any = {};
}

describe('Marquee', () => {
    beforeEach(() => {
        TestBed.configureTestingModule({ providers: [provideZonelessChangeDetection()] });
    });

    it('renders the root, track and two groups, the second hidden from assistive tech', async () => {
        const fixture = TestBed.createComponent(Host);
        await fixture.whenStable();
        const root: HTMLElement = fixture.nativeElement.querySelector('p-marquee');
        expect(root.classList.contains('p-marquee')).toBe(true);
        expect(root.classList.contains('p-marquee-vertical')).toBe(true);
        expect(root.getAttribute('aria-label')).toBe('Logos');
        const groups = root.querySelectorAll('.p-marquee-track > .p-marquee-group');
        expect(groups.length).toBe(2);
        expect(groups[1].getAttribute('aria-hidden')).toBe('true');
        expect(groups[0].querySelector('.inner')?.textContent).toBe('A');
    });

    it('applies pass-through classes to root, track and group', async () => {
        const fixture = TestBed.createComponent(Host);
        fixture.componentInstance.pt = { root: { class: 'pt-root' }, track: { class: 'pt-track' }, group: { class: 'pt-group' } };
        await fixture.whenStable();
        fixture.detectChanges();
        await fixture.whenStable();
        const root: HTMLElement = fixture.nativeElement.querySelector('p-marquee');
        expect(root.classList.contains('pt-root')).toBe(true);
        expect(root.querySelector('.p-marquee-track')!.classList.contains('pt-track')).toBe(true);
        expect(root.querySelector('.p-marquee-group')!.classList.contains('pt-group')).toBe(true);
    });
});

describe('marquee logic', () => {
    it('wraps time into the duration', () => {
        expect(wrapTime(2500, 1000)).toBe(500);
        expect(wrapTime(-250, 1000)).toBe(750);
        expect(wrapTime(5, 0)).toBe(0);
    });
    it('maps drag distance to animation time', () => {
        expect(dragToTime(0, -100, 400, 1000, false)).toBe(250);
        expect(dragToTime(0, -100, 400, 1000, true)).toBe(750);
        expect(dragToTime(100, 40, 400, 1000, false)).toBe(0);
        expect(dragToTime(100, 10, 0, 1000, false)).toBe(100);
    });
});
