import { ChangeDetectionStrategy, Component, provideZonelessChangeDetection, signal, viewChild } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { PDFDocument, StandardFonts } from 'pdf-lib';
import { beforeEach, describe, expect, it } from 'vitest';
import { PdfHistory, type PdfSnapshot } from './pdf-history';
import { PdfSession } from './pdf-session';
import { PdfEditor } from './pdfeditor';

const wait = (ms = 100) => new Promise((r) => setTimeout(r, ms));

async function makePdf(pages = 3): Promise<Uint8Array> {
    const doc = await PDFDocument.create();
    const font = await doc.embedFont(StandardFonts.Helvetica);

    for (let i = 0; i < pages; i++) doc.addPage([300, 400]).drawText(`Page ${i + 1}`, { x: 20, y: 360, size: 24, font });

    return doc.save();
}

const snap = (bytes: Uint8Array, page = 0): PdfSnapshot => ({ annotations: [], bytes, page });

describe('PdfHistory', () => {
    it('undoes and redoes, and a new change ends the redo', () => {
        const h = new PdfHistory();
        const a = new Uint8Array(1);

        h.remember(snap(a, 1));
        expect(h.canUndo()).toBe(true);

        const back = h.undo(snap(a, 2));

        expect(back?.page).toBe(1);
        expect(h.canRedo()).toBe(true);
        expect(h.redo(snap(a, 1))?.page).toBe(2);

        h.undo(snap(a, 2));
        h.remember(snap(a, 3));
        expect(h.canRedo()).toBe(false);
    });

    it('keeps no more steps than its limit', () => {
        const h = new PdfHistory(3);
        const a = new Uint8Array(1);

        for (let i = 0; i < 10; i++) h.remember(snap(a, i));

        const pages: number[] = [];

        for (let s = h.undo(snap(a)); s; s = h.undo(snap(a))) pages.push(s.page);

        expect(pages).toEqual([9, 8, 7]);
    });

    it('counts a file once however many steps point at it, and drops the oldest past the byte cap', () => {
        const h = new PdfHistory(50, 100);
        const big = new Uint8Array(60);

        h.remember(snap(big));
        h.remember(snap(big));
        h.remember(snap(big));
        expect(h.bytes()).toBe(60);

        h.remember(snap(new Uint8Array(60)));

        // Two different files of 60 bytes do not fit in 100: the steps that pointed at the first one go, but the newest stays.
        expect(h.bytes()).toBeLessThanOrEqual(100);
        expect(h.canUndo()).toBe(true);
    });

    it('takes back a record whose change failed', () => {
        const h = new PdfHistory();

        h.remember(snap(new Uint8Array(1)));
        h.discard();

        expect(h.canUndo()).toBe(false);
    });
});

describe('PdfSession', () => {
    it('lets a later opening overtake an earlier one', async () => {
        const session = new PdfSession();
        const [first, second] = await Promise.all([makePdf(2), makePdf(5)]);
        const [a, b] = await Promise.all([session.open(first), session.open(second)]);

        expect(a).toBeNull();
        expect(b?.pages).toBe(5);
        expect(session.pages()).toHaveLength(5);

        session.destroy();
    });

    it('drops an opening that lands after the end of the session', async () => {
        const session = new PdfSession();
        const opening = session.open(await makePdf(2));

        session.destroy();

        expect(await opening).toBeNull();
        expect(session.pages()).toHaveLength(0);
    });
});

@Component({
    standalone: true,
    imports: [PdfEditor],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `<p-pdfeditor
        [src]="src()"
        [(pageIndex)]="pageIndex"
        [(scale)]="scale"
        [(tool)]="tool"
        workerSrc="/unused.mjs"
        assetsUrl="/unused/"
        (failed)="failures.push($event.message)"
        (loaded)="loaded = loaded + 1"
        style="height: 600px; width: 900px"
    />`
})
class Host {
    readonly editor = viewChild.required(PdfEditor);
    readonly src = signal<Uint8Array | null>(null);
    readonly pageIndex = signal(0);
    readonly scale = signal(1);
    readonly tool = signal<any>('select');
    failures: string[] = [];
    loaded = 0;
}

describe('PdfEditor parts', () => {
    let fixture: ComponentFixture<Host>;
    let host: Host;
    const root = () => fixture.nativeElement as HTMLElement;
    const key = (k: string, target: Element = root().querySelector('p-pdfeditor')!, extra: KeyboardEventInit = {}) => target.dispatchEvent(new KeyboardEvent('keydown', { key: k, bubbles: true, ...extra }));

    beforeEach(async () => {
        await TestBed.configureTestingModule({ imports: [Host], providers: [provideZonelessChangeDetection()] }).compileComponents();
        fixture = TestBed.createComponent(Host);
        host = fixture.componentInstance;
        document.body.appendChild(fixture.nativeElement);
        await fixture.whenStable();
        host.src.set(await makePdf(4));
        await fixture.whenStable();

        for (let i = 0; i < 200 && host.loaded === 0; i++) await wait(20);

        await wait(150);
        await fixture.whenStable();
    });

    it('opens a document with the deprecated pdf.js inputs set, which do nothing', () => {
        expect(host.failures).toEqual([]);
        expect(host.editor().pages()).toHaveLength(4);
    });

    it('marks its state in data attributes', () => {
        const el = root().querySelector('p-pdfeditor') as HTMLElement;

        expect(el.dataset['scope']).toBe('pdfeditor');
        expect(el.dataset['tool']).toBe('select');
        expect(root().querySelector('[data-part="toolbar"]')).not.toBeNull();
    });

    it('pages with the keys, and Escape goes back to selecting', async () => {
        key('PageDown');
        key('PageDown');
        await fixture.whenStable();
        expect(host.pageIndex()).toBe(2);

        key('Home');
        await fixture.whenStable();
        expect(host.pageIndex()).toBe(0);

        key('End');
        await fixture.whenStable();
        expect(host.pageIndex()).toBe(3);

        host.tool.set('rectangle');
        await fixture.whenStable();
        key('Escape');
        await fixture.whenStable();
        expect(host.tool()).toBe('select');
    });

    it('moves between thumbnails with the arrow keys, which belong to the rail', async () => {
        const second = root().querySelector('nav button[data-index="1"]') as HTMLElement;
        const first = root().querySelector('nav button[data-index="0"]') as HTMLElement;

        expect(first.getAttribute('aria-current')).toBe('page');
        expect(first.tabIndex).toBe(0);
        expect(second.tabIndex).toBe(-1);

        key('ArrowDown', first);
        await fixture.whenStable();
        expect(host.pageIndex()).toBe(1);
        expect(second.getAttribute('aria-current')).toBe('page');
    });

    it('zooms with ctrl and the wheel, within its limits', async () => {
        const stage = root().querySelector('.p-pdfeditor-stage') as HTMLElement;

        stage.dispatchEvent(new WheelEvent('wheel', { deltaY: -100, ctrlKey: true, bubbles: true, cancelable: true }));
        await fixture.whenStable();
        expect(host.scale()).toBeCloseTo(1.1, 2);

        for (let i = 0; i < 60; i++) host.editor().zoomIn();

        expect(host.scale()).toBe(5);
    });

    it('fits the page to the width of the stage', async () => {
        host.editor().fitWidth();
        await fixture.whenStable();

        const stage = root().querySelector('.p-pdfeditor-stage') as HTMLElement;
        const style = getComputedStyle(stage);
        const room = stage.clientWidth - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight);

        expect(host.scale() * 300).toBeCloseTo(room, 0);
    });

    it('shows an error message when what it is given is not a PDF', async () => {
        host.src.set(new TextEncoder().encode('hello'));
        await fixture.whenStable();
        await wait(300);
        await fixture.whenStable();

        expect(root().querySelector('.p-pdfeditor-placeholder p-message, .p-pdfeditor-placeholder .p-message')?.textContent).toContain('This is not a PDF');
    });

    it('does not draw the thumbnails of the pages that are far out of view until they come into it', async () => {
        const long = TestBed.createComponent(Host);

        document.body.appendChild(long.nativeElement);
        long.componentInstance.src.set(await makePdf(60));
        await long.whenStable();

        for (let i = 0; i < 200 && long.componentInstance.loaded === 0; i++) await wait(20);

        await wait(600);

        const drawn = [...long.nativeElement.querySelectorAll('canvas[data-thumbnail]')].filter((c) => (c as HTMLCanvasElement).width !== 300);
        const last = long.nativeElement.querySelector('canvas[data-thumbnail][data-index="59"]') as HTMLCanvasElement;

        // A canvas that has not been drawn keeps the default 300 x 150 size.
        expect(drawn.length).toBeLessThan(60);
        expect(last.width).toBe(300);
        long.destroy();
    });
});
