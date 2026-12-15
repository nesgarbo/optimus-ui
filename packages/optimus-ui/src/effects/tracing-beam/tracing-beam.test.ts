import { Component, provideZonelessChangeDetection } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it } from 'vitest';
import { TracingBeam } from './tracing-beam';

@Component({
    standalone: true,
    imports: [TracingBeam],
    template: `<p-tracing-beam [pt]="pt"><p class="inner">Hello</p></p-tracing-beam>`
})
class Host {
    pt: any = {};
}

describe('TracingBeam', () => {
    beforeEach(() => {
        TestBed.configureTestingModule({ providers: [provideZonelessChangeDetection()] });
    });

    it('renders the root, a hidden rail and the projected content', async () => {
        const fixture = TestBed.createComponent(Host);
        await fixture.whenStable();
        const root: HTMLElement = fixture.nativeElement.querySelector('p-tracing-beam');
        expect(root.classList.contains('p-tracing-beam')).toBe(true);
        expect(root.querySelector('.p-tracing-beam-rail')!.getAttribute('aria-hidden')).toBe('true');
        expect(root.querySelector('.p-tracing-beam-content .inner')?.textContent).toBe('Hello');
    });

    it('applies pass-through classes to root, rail and content', async () => {
        const fixture = TestBed.createComponent(Host);
        fixture.componentInstance.pt = { root: { class: 'pt-root' }, rail: { class: 'pt-rail' }, content: { class: 'pt-content' } };
        await fixture.whenStable();
        fixture.detectChanges();
        await fixture.whenStable();
        const root: HTMLElement = fixture.nativeElement.querySelector('p-tracing-beam');
        expect(root.classList.contains('pt-root')).toBe(true);
        expect(root.querySelector('.p-tracing-beam-rail')!.classList.contains('pt-rail')).toBe(true);
        expect(root.querySelector('.p-tracing-beam-content')!.classList.contains('pt-content')).toBe(true);
    });
});
