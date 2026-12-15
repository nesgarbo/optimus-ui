import { Component, provideZonelessChangeDetection } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it } from 'vitest';
import { AnimatedTimeline, AnimatedTimelineEntry } from './animated-timeline';

@Component({
    standalone: true,
    imports: [AnimatedTimeline, AnimatedTimelineEntry],
    template: `<p-animated-timeline [pt]="pt" orientation="right">
        <p-animated-timeline-entry [pt]="entryPt"
            ><h3 entryTitle>Title</h3>
            <p class="body">Body</p></p-animated-timeline-entry
        >
    </p-animated-timeline>`
})
class Host {
    pt: any = {};
    entryPt: any = {};
}

describe('AnimatedTimeline', () => {
    beforeEach(() => {
        TestBed.configureTestingModule({ providers: [provideZonelessChangeDetection()] });
    });

    it('renders the timeline, a hidden line and an entry with title and body', async () => {
        const fixture = TestBed.createComponent(Host);
        await fixture.whenStable();
        const root: HTMLElement = fixture.nativeElement.querySelector('p-animated-timeline');
        expect(root.classList.contains('p-animated-timeline')).toBe(true);
        expect(root.classList.contains('p-animated-timeline-right')).toBe(true);
        expect(root.querySelector('.p-animated-timeline-line')!.getAttribute('aria-hidden')).toBe('true');
        const entry = root.querySelector('p-animated-timeline-entry')!;
        expect(entry.classList.contains('p-animated-timeline-entry')).toBe(true);
        expect(entry.querySelector('.p-animated-timeline-entry-title h3')?.textContent).toBe('Title');
        expect(entry.querySelector('.p-animated-timeline-entry-content .body')?.textContent).toBe('Body');
    });

    it('applies pass-through classes to the timeline and to its entries', async () => {
        const fixture = TestBed.createComponent(Host);
        fixture.componentInstance.pt = { root: { class: 'pt-root' }, line: { class: 'pt-line' } };
        fixture.componentInstance.entryPt = { root: { class: 'pt-entry' }, circle: { class: 'pt-circle' }, title: { class: 'pt-title' } };
        await fixture.whenStable();
        fixture.detectChanges();
        await fixture.whenStable();
        const root: HTMLElement = fixture.nativeElement.querySelector('p-animated-timeline');
        expect(root.classList.contains('pt-root')).toBe(true);
        expect(root.querySelector('.p-animated-timeline-line')!.classList.contains('pt-line')).toBe(true);
        const entry = root.querySelector('p-animated-timeline-entry')!;
        expect(entry.classList.contains('pt-entry')).toBe(true);
        expect(entry.querySelector('.p-animated-timeline-circle')!.classList.contains('pt-circle')).toBe(true);
        expect(entry.querySelector('.p-animated-timeline-entry-title')!.classList.contains('pt-title')).toBe(true);
    });
});
