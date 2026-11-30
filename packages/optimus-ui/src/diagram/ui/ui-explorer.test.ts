import { ChangeDetectionStrategy, Component, provideZonelessChangeDetection, signal, viewChild } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { edge, model, node } from '../core/session-testing';
import type { DiagramViewport } from '../diagram-viewport';
import { DiagramExplorerUI } from './ui-explorer';
import { DiagramOverviewUI } from './ui-overview';
import { createDiagramUITestContext, type DiagramUITestContext } from './ui-testing';

const settle = async (fixture?: ComponentFixture<unknown>) => {
    await fixture?.whenStable();
    await new Promise((resolve) => setTimeout(resolve, 0));
    await fixture?.whenStable();
};

const fixtureModel = () =>
    model(
        [
            node('a', 0, 0, { data: { title: 'Receive request' } }),
            node('b', 300, 0, { data: { title: 'Review request' } }),
            node('c', 0, 200, { data: { title: 'Archive' }, layerId: 'hidden' }),
            ...Array.from({ length: 24 }, (_, i) => node('extra-' + i, 600 + i * 10, 0, { data: { title: 'Extra ' + i } }))
        ],
        [edge('ab', 'a', 'b')],
        {
            layers: [
                { id: 'layer', pageId: 'page', name: 'Main' },
                { id: 'hidden', pageId: 'page', name: 'Audit', visible: false }
            ]
        }
    );

const canvas = {
    focused: 0,
    focus() {
        this.focused++;
    }
};

@Component({
    standalone: true,
    imports: [DiagramExplorerUI, DiagramOverviewUI],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `<p-diagram-explorer-ui [canvas]="canvas" /><p-diagram-overview-ui />`
})
class Host {
    readonly explorer = viewChild.required(DiagramExplorerUI);
    readonly overview = viewChild.required(DiagramOverviewUI);
    readonly canvas = signal(canvas)() as unknown as DiagramViewport;
}

describe('DiagramExplorerUI and DiagramOverviewUI', () => {
    let ctx: DiagramUITestContext;
    let fixture: ComponentFixture<Host>;
    let explorer: DiagramExplorerUI;

    beforeEach(async () => {
        ctx = createDiagramUITestContext(fixtureModel());
        ctx.session.resize(800, 600);
        await TestBed.configureTestingModule({ imports: [Host], providers: [provideZonelessChangeDetection(), ...ctx.providers] }).compileComponents();
        fixture = TestBed.createComponent(Host);
        await settle(fixture);
        explorer = fixture.componentInstance.explorer();
        canvas.focused = 0;
    });

    afterEach(() => {
        fixture.destroy();
        ctx.dispose();
    });

    it('pages the current matches in batches of 20', () => {
        expect(explorer.result().matching).toBe(28);
        expect(explorer.result().entries).toHaveLength(20);

        explorer.next();

        expect(explorer.result().offset).toBe(20);
        expect(explorer.result().entries).toHaveLength(8);

        explorer.next();

        expect(explorer.result().offset).toBe(20);

        explorer.previous();

        expect(explorer.result().offset).toBe(0);
    });

    it('resets the offset when the search changes', () => {
        explorer.next();
        explorer.setSearch('review');

        expect(explorer.offset()).toBe(0);
        expect(explorer.result().entries.map((e) => e.id)).toEqual(['a', 'b', 'ab']);
    });

    it('selects an available result and keeps the view', () => {
        explorer.setSearch('Receive');

        const before = ctx.session.getSnapshot().viewport;

        expect(explorer.select(explorer.result().entries[0])).toBe(true);
        expect(ctx.session.getSnapshot().selectedIds).toEqual(['a']);
        expect(ctx.session.getSnapshot().viewport).toEqual(before);
    });

    it('reveals, selects and focuses a result', () => {
        explorer.setSearch('Extra 20');

        const entry = explorer.result().entries[0];

        expect(entry.id).toBe('extra-20');
        expect(explorer.reveal(entry)).toBe(true);
        expect(ctx.session.getSnapshot().focusedId).toBe('extra-20');
        expect(ctx.session.getSnapshot().selectedIds).toEqual(['extra-20']);
    });

    it('reveals through the UI and gives the canvas the keyboard focus', () => {
        explorer.setSearch('Receive');
        explorer.revealAndFocus(explorer.result().entries[0]);

        expect(canvas.focused).toBe(1);
    });

    it('refuses an unavailable result with a reason and leaves the selection alone', () => {
        explorer.setSearch('Archive');

        const entry = explorer.result().entries.find((e) => e.id === 'c')!;

        expect(entry).toMatchObject({ available: false, unavailableReason: 'Hidden by the layer Audit' });
        expect(explorer.select(entry)).toBe(false);
        expect(explorer.feedback()).toContain('Hidden by the layer Audit');
        expect(ctx.session.getSnapshot().selectedIds).toEqual([]);
    });

    it('rechecks a stale row instead of acting on it', () => {
        explorer.setSearch('Receive');

        const entry = explorer.result().entries[0];

        ctx.store.transact({ id: 'rename', origin: { kind: 'api' }, commands: [{ kind: 'update', collection: 'nodes', id: 'a', changes: { data: { title: 'Renamed' } } }] });

        expect(explorer.select(entry)).toBe(false);
        expect(explorer.feedback()).toBe('The result changed; search again.');
    });

    it('maps the visible nodes in the overview and marks the selection', () => {
        const overview = fixture.componentInstance.overview();

        expect(overview.nodeCount()).toBe(26);

        const a = overview.nodes().find((n) => n.id === 'a')!;

        expect(overview.selected(a)).toBe(false);

        ctx.session.select(['a']);

        expect(overview.selected(a)).toBe(true);
        expect(overview.rect(a).width).toBeGreaterThan(0);
    });
});
