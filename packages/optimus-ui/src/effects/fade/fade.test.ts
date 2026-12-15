import { Component, provideZonelessChangeDetection } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { Fade } from './fade';

// jsdom has no IntersectionObserver or ResizeObserver: a stub that can be triggered by hand.
class FakeObserver {
    static last?: FakeObserver;
    constructor(private cb: (entries: any[]) => void) {
        FakeObserver.last = this;
    }
    observe() {}
    unobserve() {}
    disconnect() {}
    trigger(isIntersecting: boolean) {
        this.cb([{ isIntersecting }]);
    }
}
const io = { trigger: (v: boolean) => FakeObserver.last?.trigger(v) };

@Component({
    standalone: true,
    imports: [Fade],
    template: `<p-fade [pt]="pt"><span class="inner">Hello</span></p-fade>`
})
class Host {
    pt: any = {};
}

describe('Fade', () => {
    beforeEach(() => {
        vi.stubGlobal('IntersectionObserver', FakeObserver);
        vi.stubGlobal('ResizeObserver', FakeObserver);
        TestBed.configureTestingModule({ providers: [provideZonelessChangeDetection()] });
    });

    afterEach(() => vi.unstubAllGlobals());

    it('renders the root with the p-fade class', async () => {
        const fixture = TestBed.createComponent(Host);
        await fixture.whenStable();
        const root: HTMLElement = fixture.nativeElement.querySelector('p-fade');
        expect(root.classList.contains('p-fade')).toBe(true);
        expect(root.querySelector('.p-fade-content .inner')?.textContent).toBe('Hello');
    });

    it('applies pass-through classes', async () => {
        const fixture = TestBed.createComponent(Host);
        fixture.componentInstance.pt = { root: { class: 'pt-root' }, content: { class: 'pt-content' } };
        await fixture.whenStable();
        fixture.detectChanges();
        await fixture.whenStable();
        const root: HTMLElement = fixture.nativeElement.querySelector('p-fade');
        expect(root.classList.contains('pt-root')).toBe(true);
        expect(root.querySelector('.p-fade-content')!.classList.contains('pt-content')).toBe(true);
    });

    it('shows the content once it intersects', async () => {
        const fixture = TestBed.createComponent(Host);
        await fixture.whenStable();
        const root: HTMLElement = fixture.nativeElement.querySelector('p-fade');
        const content = root.querySelector('.p-fade-content')!;
        expect(content.classList.contains('p-fade-visible')).toBe(false);
        io.trigger(true);
        await fixture.whenStable();
        expect(content.classList.contains('p-fade-visible')).toBe(true);
    });
});
