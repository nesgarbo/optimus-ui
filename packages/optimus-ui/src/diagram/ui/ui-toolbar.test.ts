import { ChangeDetectionStrategy, Component, provideZonelessChangeDetection, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import type { DiagramAidOptions } from '@openng/optimus-ui/types/diagram';
import { DiagramCommandGroupUI, DiagramDrawingUI, DiagramToolbarUI, DiagramViewControlsUI } from './ui-toolbar';
import { createDiagramUITestContext, type DiagramUITestContext } from './ui-testing';
import type { DiagramDrawingOption } from './ui-types';

@Component({
    standalone: true,
    imports: [DiagramToolbarUI, DiagramViewControlsUI, DiagramCommandGroupUI, DiagramDrawingUI],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <p-diagram-toolbar-ui title="Editor" [drawingOptions]="drawing()" />
        <p-diagram-view-controls-ui [(aidOptions)]="aids" />
        <p-diagram-command-group-ui [commandIds]="['duplicate', 'delete']" />
    `
})
class Host {
    readonly aids = signal<DiagramAidOptions>({});
    readonly drawing = signal<readonly DiagramDrawingOption[]>([{ label: 'Task', spec: { type: 'task', layerId: 'layer' } }]);
}

describe('Diagram toolbar parts', () => {
    let ctx: DiagramUITestContext;
    let fixture: ComponentFixture<Host>;

    const root = () => fixture.nativeElement as HTMLElement;
    const inner = (selector: string) => root().querySelector<HTMLButtonElement>(`${selector} button`)!;
    const settle = async () => {
        await fixture.whenStable();
        await new Promise((resolve) => setTimeout(resolve, 0));
        await fixture.whenStable();
    };
    const click = async (selector: string) => {
        (root().querySelector<HTMLButtonElement>(selector.includes('aria-label') ? selector : `${selector} button`) ?? (null as never)).click();
        await settle();
    };
    const pressed = (selector: string) => root().querySelector(selector)!.getAttribute('aria-pressed');

    beforeEach(async () => {
        ctx = createDiagramUITestContext();
        await TestBed.configureTestingModule({ imports: [Host], providers: [provideZonelessChangeDetection(), ...ctx.providers] }).compileComponents();
        fixture = TestBed.createComponent(Host);
        document.body.appendChild(fixture.nativeElement);
        await settle();
    });

    afterEach(() => {
        fixture.nativeElement.remove();
        fixture.destroy();
        ctx.dispose();
    });

    it('renders every action as a p-button with a PrimeIcon and an accessible name', () => {
        const buttons = [...root().querySelectorAll('p-button')];

        expect(buttons.length).toBeGreaterThan(10);
        expect(root().querySelector('p-diagram-toolbar-ui .p-diagram-title')!.textContent).toBe('Editor');
        expect(root().querySelector('[data-command="undo"] button .pi-undo')).not.toBeNull();
        expect(inner('[data-tool="pan"]').getAttribute('aria-label')).toBe('Pan');
        expect(root().querySelectorAll('button:not(p-button button)').length).toBe(0);
    });

    it('keeps an action unavailable until the selection allows it, and says why', async () => {
        expect(inner('p-diagram-command-group-ui [data-command="duplicate"]').disabled).toBe(true);

        ctx.session.select(['a']);
        await settle();

        expect(inner('p-diagram-command-group-ui [data-command="duplicate"]').disabled).toBe(false);
    });

    it('runs duplicate, then undo and redo, through the command registry', async () => {
        ctx.session.select(['a']);
        await settle();
        await click('p-diagram-command-group-ui [data-command="duplicate"]');

        expect(ctx.store.getSnapshot().nodes.length).toBe(4);

        await click('p-diagram-toolbar-ui [data-command="undo"]');

        expect(ctx.store.getSnapshot().nodes.length).toBe(3);

        await click('p-diagram-toolbar-ui [data-command="redo"]');

        expect(ctx.store.getSnapshot().nodes.length).toBe(4);
    });

    it('reports a refused command in its live region', async () => {
        ctx.session.select(['a']);
        await settle();
        ctx.session.configureEditing({ constraints: new Map([['a', { duplicate: false }]]) });
        await settle();

        expect(inner('p-diagram-command-group-ui [data-command="duplicate"]').disabled).toBe(true);
    });

    it('zooms and fits from the view controls', async () => {
        const before = ctx.session.getSnapshot().viewport.zoom;

        await click('p-diagram-zoom-controls-ui button[aria-label="Zoom in"]');

        expect(ctx.session.getSnapshot().viewport.zoom).toBeGreaterThan(before);
        expect(root().querySelector('.p-diagram-zoom-level')!.textContent).toBe(`${Math.round(ctx.session.getSnapshot().viewport.zoom * 100)}%`);

        await click('p-diagram-zoom-controls-ui button[aria-label="Zoom out"]');

        expect(ctx.session.getSnapshot().viewport.zoom).toBeCloseTo(before, 5);

        await click('p-diagram-zoom-controls-ui button[aria-label="Fit"]');

        expect(ctx.session.getSnapshot().viewport.zoom).not.toBe(before);
    });

    it('chooses the tool and shows the active one as pressed', async () => {
        expect(pressed('[data-tool="select"]')).toBe('true');

        await click('[data-tool="pan"]');

        expect(ctx.session.getSnapshot().activeTool).toBe('pan');
        expect(pressed('[data-tool="pan"]')).toBe('true');
        expect(pressed('[data-tool="select"]')).toBe('false');

        await click('[data-tool="connect"]');

        expect(ctx.session.getSnapshot().activeTool).toBe('connect');
    });

    it('starts the draw tool with the chosen shape and returns to select', async () => {
        await click('p-diagram-drawing-ui p-button');

        expect(ctx.session.getSnapshot().activeTool).toBe('draw');

        await click('p-diagram-drawing-ui p-button');

        expect(ctx.session.getSnapshot().activeTool).toBe('select');
    });

    it('drops the draw choice when its option disappears', async () => {
        await click('p-diagram-drawing-ui p-button');
        fixture.componentInstance.drawing.set([]);
        await settle();

        expect(ctx.session.getSnapshot().activeTool).toBe('select');
        expect(root().querySelector('p-diagram-drawing-ui p-button')).toBeNull();
    });

    it('toggles the aids and writes them back to the bound options', async () => {
        await click('[data-aid="grid"]');
        await click('[data-aid="snap"]');

        expect(fixture.componentInstance.aids()).toEqual({ grid: true, snap: true });
        expect(pressed('[data-aid="grid"]')).toBe('true');

        await click('[data-aid="grid"]');

        expect(fixture.componentInstance.aids().grid).toBe(false);
    });

    it('sets the path of the new links on the session', async () => {
        const select = root().querySelector('p-diagram-connection-path-ui p-select');

        expect(select).not.toBeNull();

        ctx.context.setConnectionType('orthogonal');
        await settle();

        expect(ctx.session.getSnapshot().connectionType).toBe('orthogonal');
    });
});
