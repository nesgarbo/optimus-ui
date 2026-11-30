import { ChangeDetectionStrategy, Component, provideZonelessChangeDetection, signal, viewChild } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import type { DiagramPersistenceLoader, DiagramPersistenceSaver } from '@openng/optimus-ui/types/diagram';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { createDiagramPaletteCollection } from '../core/palette';
import { registerDiagramPaletteSymbols } from '../core/palette';
import { createDiagramBasicLibrary, createDiagramLibraryPalette } from '../core/libraries';
import { createDiagramSymbolRegistry } from '../core/symbols';
import { DiagramOutputHost } from './ui-output';
import { DiagramPaletteRoot, DiagramPaletteTarget, DiagramPaletteUI } from './ui-palette';
import { DiagramPersistenceHost } from './ui-persistence';
import { DiagramSelectionInspectorModel } from './ui-inspector-model';
import { DiagramToolbarModel } from './ui-toolbar-model';
import { DiagramWorkspaceHost } from './ui-workspace';
import { createDiagramUITestContext, type DiagramUITestContext } from './ui-testing';

const settle = async (fixture?: ComponentFixture<unknown>) => {
    await fixture?.whenStable();
    await new Promise((resolve) => setTimeout(resolve, 0));
    await fixture?.whenStable();
};

describe('DiagramToolbarModel', () => {
    let ctx: DiagramUITestContext;
    let model: DiagramToolbarModel;

    beforeEach(() => {
        ctx = createDiagramUITestContext();
        TestBed.configureTestingModule({ providers: [provideZonelessChangeDetection(), ...ctx.providers] });
        model = TestBed.runInInjectionContext(() => new DiagramToolbarModel());
    });

    afterEach(() => ctx.dispose());

    it('reflects the session: tool, selection, zoom and connection type', () => {
        expect(model.activeTool()).toBe('select');
        expect(model.selectedCount()).toBe(0);

        ctx.session.select(['a', 'b']);
        ctx.session.setTool('pan');
        model.setConnectionType('bezier');

        expect(model.selectedCount()).toBe(2);
        expect(model.activeTool()).toBe('pan');
        expect(model.connectionType()).toBe('bezier');
        expect(model.zoom()).toBe(ctx.session.getSnapshot().viewport.zoom);
    });

    it('runs a command and reports a refusal as feedback, then clears it', () => {
        const refused = model.run('duplicate');

        expect(refused.status).toBe('rejected');
        expect(model.feedback()).not.toBe('');
        expect(ctx.store.getSnapshot().nodes.length).toBe(3);

        ctx.session.select(['a']);

        expect(model.run('duplicate').status).toBe('committed');
        expect(model.feedback()).toBe('');
        expect(ctx.store.getSnapshot().nodes.length).toBe(4);
    });

    it('gives the state of a command with its label and availability', () => {
        expect(model.state('undo')).toMatchObject({ id: 'undo', label: 'Undo', available: false });

        ctx.session.select(['a']);
        model.run('duplicate');

        expect(model.state('undo').available).toBe(true);
    });

    it('chooses what the draw tool creates and reconciles changed options', () => {
        model.setDrawing({ type: 'task', layerId: 'layer' });

        expect(model.activeTool()).toBe('draw');
        expect(model.drawType()).toBe('task');

        model.reconcileDrawingOptions([{ label: 'Task', spec: { type: 'task', layerId: 'other' } }]);

        expect(model.drawingSpec()?.layerId).toBe('other');
        expect(model.activeTool()).toBe('draw');

        model.reconcileDrawingOptions([]);

        expect(model.drawType()).toBeNull();
        expect(model.activeTool()).toBe('select');
    });

    it('does not restart an inactive tool when options change', () => {
        model.setDrawing({ type: 'task', layerId: 'layer' });
        model.setTool('pan');
        model.reconcileDrawingOptions([{ label: 'Task', spec: { type: 'task', layerId: 'layer' } }]);

        expect(model.activeTool()).toBe('pan');
    });
});

describe('DiagramSelectionInspectorModel', () => {
    let ctx: DiagramUITestContext;
    let model: DiagramSelectionInspectorModel;

    const node = (id: string) => ctx.store.getRecord('nodes', id)!;

    beforeEach(() => {
        ctx = createDiagramUITestContext();
        TestBed.configureTestingModule({ providers: [provideZonelessChangeDetection(), ...ctx.providers] });
        model = TestBed.runInInjectionContext(() => new DiagramSelectionInspectorModel());
    });

    afterEach(() => ctx.dispose());

    it('summarizes the selection and tells a shape from a connector', () => {
        expect(model.selectionSummary()).toBe('Select one shape or connector to edit it.');

        ctx.session.select(['a']);

        expect(model.node()?.id).toBe('a');
        expect(model.connector()).toBeNull();

        ctx.session.select(['ab']);

        expect(model.connector()?.id).toBe('ab');
        expect(model.node()).toBeNull();

        ctx.session.select(['a', 'b']);

        expect(model.selectedCount()).toBe(2);
        expect(model.selectionSummary()).toBe('2 items selected');
        expect(model.node()).toBeNull();
    });

    it('edits position, size and rotation and returns the committed value', () => {
        ctx.session.select(['a']);

        expect(model.setCoordinate('a', 'x', 50)).toBe(50);
        expect(node('a').bounds.x).toBe(50);
        expect(model.setCoordinate('a', 'y', -20)).toBe(-20);
        expect(model.setSize('a', 'width', 160)).toBe(160);
        expect(node('a').bounds.width).toBe(160);
        expect(model.setSize('a', 'height', 100)).toBe(100);
        expect(model.setRotation('a', 90)).toBe(90);
        expect(node('a').rotation).toBe(90);
        expect(model.status()).toBe('');
    });

    it('keeps one edit as one undo step', () => {
        const before = ctx.store.historySize;

        model.setCoordinate('a', 'x', 40);

        expect(ctx.store.historySize).toBe(before + 1);

        ctx.session.undo();

        expect(node('a').bounds.x).toBe(0);
    });

    it('rolls back to the model value when an edit is refused, and says why', () => {
        ctx.session.configureEditing({ constraints: new Map([['a', { move: false, resize: false, rotate: false, content: false }]]) });

        expect(model.setCoordinate('a', 'x', 70)).toBe(0);
        expect(model.status()).toContain('Not saved');
        expect(node('a').bounds.x).toBe(0);
        expect(model.setSize('a', 'width', 300)).toBe(100);
        expect(model.setRotation('a', 45)).toBe(0);
        expect(model.setName('a', 'Renamed')).toBe('');
        expect(node('a').data?.['title']).toBeUndefined();
        expect(model.can({ kind: 'move', delta: { x: 1, y: 0 } })).toBe(false);
    });

    it('refuses a size that is not positive without touching the model', () => {
        expect(model.setSize('a', 'width', 0)).toBe(100);
        expect(model.setSize('a', 'height', -3)).toBe(50);
        expect(model.status()).toContain('Not saved');
    });

    it('answers null for a record that is gone', () => {
        expect(model.setCoordinate('missing', 'x', 1)).toBeNull();
        expect(model.status()).toBe('The selection changed; nothing was saved.');
        expect(model.setName('missing', 'x')).toBeNull();
    });

    it('sets the name in data.title through the content editor', () => {
        expect(model.setName('a', 'Review')).toBe('Review');
        expect(node('a').data?.['title']).toBe('Review');
    });

    it('writes a refused native input back to its previous value', () => {
        ctx.session.configureEditing({ constraints: new Map([['a', { move: false }]]) });

        const input = document.createElement('input');

        input.value = '99';
        model.coordinate('a', 'x', input);

        expect(input.value).toBe('0');
    });

    it('edits the path and the markers of a connector with rollback on rejection', () => {
        ctx.session.select(['ab']);

        expect(model.setConnectorPath('ab', 'orthogonal')).toBe('orthogonal');
        expect(ctx.store.getRecord('connectors', 'ab')!.type).toBe('orthogonal');
        expect(model.setConnectorDecorator('ab', 'target', 'arrow')).toBe('arrow');
        expect(ctx.store.getRecord('connectors', 'ab')!.targetDecorator?.kind).toBe('arrow');
        expect(model.setConnectorDecorator('ab', 'target', 'none')).toBe('none');
        expect(ctx.store.getRecord('connectors', 'ab')!.targetDecorator).toBeUndefined();
        expect(model.canConnectorPath('ab')).toBe(true);

        ctx.session.configureEditing({ readOnly: true });

        expect(model.setConnectorPath('ab', 'bezier')).toBe('orthogonal');
        expect(model.canConnectorPath('ab')).toBe(false);
        expect(model.status()).toContain('Not saved');
    });

    it('creates, edits and removes the first label of a shape', () => {
        ctx.session.select(['a']);

        expect(model.nodeLabel()).toBe('');
        expect(model.setNodeLabel('a', 'Hello')).toBe('Hello');
        expect(node('a').labels[0]).toMatchObject({ text: 'Hello', layout: 'centered-inside' });
        expect(model.nodeLabel()).toBe('Hello');
        expect(model.labelOptions()).toHaveLength(1);
        expect(model.chosenLabelId()).toBe(node('a').labels[0].id);
        expect(model.setNodeLabel('a', 'World')).toBe('World');
        expect(node('a').labels).toHaveLength(1);
        expect(model.setNodeLabel('a', '')).toBe('');
        expect(node('a').labels).toHaveLength(0);
    });

    it('edits the properties of a chosen label', () => {
        ctx.session.select(['ab']);
        model.setConnectorLabel('ab', 'link');

        const label = ctx.store.getRecord('connectors', 'ab')!.labels[0];

        expect(label.path?.fraction).toBe(0.5);
        expect(model.setSelectedLabelProperty('ab', label.id, 'align', 'end')).toBe('end');
        expect(model.setSelectedLabelProperty('ab', label.id, 'pathFraction', 0.25)).toBe(0.25);
        expect(model.setSelectedLabelProperty('ab', label.id, 'fontSize', 20)).toBe(20);
        expect(model.setSelectedLabelProperty('ab', label.id, 'fontColor', '#ff0000')).toBe('#ff0000');
        expect(ctx.store.getRecord('connectors', 'ab')!.labels[0]).toMatchObject({ align: 'end', path: { fraction: 0.25 }, font: { size: 20, color: '#ff0000' } });
        expect(model.setSelectedLabelProperty('ab', label.id, 'fontColor', '')).toBe('');
        expect(ctx.store.getRecord('connectors', 'ab')!.labels[0].font?.color).toBeUndefined();
        expect(model.setSelectedLabelProperty('ab', 'gone', 'align', 'start')).toBeNull();
    });

    it('follows the label the canvas selected', () => {
        ctx.session.select(['a']);
        model.setNodeLabel('a', 'One');

        const id = node('a').labels[0].id;

        ctx.session.selectLabel('a', id);

        expect(model.selectedLabelId()).toBe(id);
        expect(model.selectedLabel()?.text).toBe('One');
    });

    it('applies registry commands to a selection of several shapes', () => {
        ctx.session.select(['a']);

        expect(model.canSelection('align-left')).toBe(false);

        ctx.session.select(['a', 'b', 'c']);
        ctx.session.setTool('select');
        ctx.store.transact({ id: 'move', origin: { kind: 'api' }, commands: [{ kind: 'update', collection: 'nodes', id: 'b', changes: { bounds: { x: 200, y: 80, width: 100, height: 50 } } }] });

        expect(model.canSelection('align-top')).toBe(true);
        expect(model.applySelection('align-top')).toBe(true);
        expect(node('b').bounds.y).toBe(node('a').bounds.y);
    });
});

@Component({
    standalone: true,
    imports: [DiagramWorkspaceHost],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `<div diagramWorkspace [activeLayerId]="layer()" (pageChange)="pages.push($event)" (layerChange)="layers.push($event); layer.set($event)"></div>`
})
class WorkspaceCmp {
    readonly workspace = viewChild.required(DiagramWorkspaceHost);
    readonly layer = signal('layer');
    readonly pages: string[] = [];
    readonly layers: string[] = [];
}

describe('DiagramWorkspaceHost', () => {
    let ctx: DiagramUITestContext;
    let fixture: ComponentFixture<WorkspaceCmp>;
    let workspace: DiagramWorkspaceHost;

    beforeEach(async () => {
        ctx = createDiagramUITestContext();
        await TestBed.configureTestingModule({ imports: [WorkspaceCmp], providers: [provideZonelessChangeDetection(), ...ctx.providers] }).compileComponents();
        fixture = TestBed.createComponent(WorkspaceCmp);
        await settle(fixture);
        workspace = fixture.componentInstance.workspace();
    });

    afterEach(() => {
        fixture.destroy();
        ctx.dispose();
    });

    it('lists the pages and the layers of the current page', () => {
        expect(workspace.pageOptions()).toEqual([{ label: 'Page', value: 'page' }]);
        expect(workspace.layerOptions()).toEqual([{ label: 'Main', value: 'layer' }]);
        expect(workspace.currentLayer()?.id).toBe('layer');
        expect(workspace.layerHasContent()).toBe(true);
    });

    it('adds a page with its first layer, asks the host to show it and undoes as one step', () => {
        const history = ctx.store.historySize;

        expect(workspace.addPage()).toBe(true);
        expect(ctx.store.getSnapshot().pages).toHaveLength(2);
        expect(ctx.store.getSnapshot().layers).toHaveLength(2);
        expect(fixture.componentInstance.pages).toEqual(['page-1']);
        expect(fixture.componentInstance.layers).toEqual(['layer-1']);
        expect(ctx.store.historySize).toBe(history + 1);

        ctx.session.undo();

        expect(ctx.store.getSnapshot().pages).toHaveLength(1);
    });

    it('names a page from its draft, and renames it', () => {
        workspace.setDraft('new-page', 'Second');
        workspace.addPage();

        expect(ctx.store.getSnapshot().pages[1].name).toBe('Second');
        expect(workspace.draftValue('new-page')).toBe('');

        workspace.setDraft('page:page', 'First');

        expect(workspace.renamePage('page')).toBe(true);
        expect(ctx.store.getRecord('pages', 'page')!.name).toBe('First');
        expect(workspace.renamePage('page', '  ')).toBe(false);
        expect(workspace.feedback()).toContain('Not saved');
    });

    it('removes an empty page but refuses one with content or the last one', () => {
        workspace.addPage();

        expect(workspace.canRemovePage('page')).toBe(false);
        expect(workspace.removePage('page')).toBe(false);
        expect(workspace.feedback()).toContain('Not saved');
        expect(workspace.removePage('page-1')).toBe(true);
        expect(ctx.store.getSnapshot().pages).toHaveLength(1);
        expect(workspace.removePage('page')).toBe(false);
    });

    it('adds, renames, hides, locks and orders layers', () => {
        expect(workspace.addLayer()).toBe(true);
        expect(fixture.componentInstance.layers).toEqual(['layer-1']);
        expect(workspace.layers().map((layer) => layer.id)).toEqual(['layer', 'layer-1']);
        expect(workspace.renameLayer('layer-1', 'Notes')).toBe(true);
        expect(ctx.store.getRecord('layers', 'layer-1')!.name).toBe('Notes');
        expect(workspace.setVisibility('layer-1', false)).toBe(true);
        expect(ctx.store.getRecord('layers', 'layer-1')!.visible).toBe(false);
        expect(workspace.setLock('layer-1', true)).toBe(true);
        expect(workspace.canMoveLayer('layer-1', -1)).toBe(true);
        expect(workspace.canMoveLayer('layer-1', 1)).toBe(false);
        expect(workspace.moveLayer('layer-1', -1)).toBe(true);
        expect(ctx.store.getOrder('layers')).toEqual(['layer-1', 'layer']);
    });

    it('moves the content of a layer to the layer chosen when it is removed', () => {
        workspace.addLayer();

        expect(workspace.relocationOptions()).toEqual([{ label: 'Layer 2', value: 'layer-1' }]);

        fixture.componentInstance.layer.set('layer');
        expect(workspace.removeLayer('layer', 'layer-1')).toBe(true);
        expect(ctx.store.getSnapshot().layers.map((layer) => layer.id)).toEqual(['layer-1']);
        expect(ctx.store.getSnapshot().nodes.every((n) => n.layerId === 'layer-1')).toBe(true);
        expect(fixture.componentInstance.layers.at(-1)).toBe('layer-1');
        expect(workspace.canRemoveLayer('layer-1')).toBe(false);
    });

    it('asks the host for a page or a layer without changing the model', () => {
        workspace.addLayer();
        fixture.componentInstance.layers.length = 0;

        expect(workspace.selectLayer('layer')).toBe(true);
        expect(workspace.selectLayer('nope')).toBe(false);
        expect(workspace.selectPage('page')).toBe(true);
        expect(fixture.componentInstance.layers).toEqual(['layer']);
        expect(fixture.componentInstance.pages).toEqual(['page']);
    });
});

@Component({
    standalone: true,
    imports: [DiagramPersistenceHost],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `<div pDiagramPersistenceHost [store]="ctx.store" [controller]="ctx.persistence" [loader]="loader" [saver]="saver" [readOnly]="readOnly()"></div>`
})
class PersistenceCmp {
    ctx!: DiagramUITestContext;
    readonly host = viewChild.required(DiagramPersistenceHost);
    readonly readOnly = signal(false);
    saved: string[] = [];
    loadText = '';
    readonly saver: DiagramPersistenceSaver = async (text) => void this.saved.push(text);
    readonly loader: DiagramPersistenceLoader = async () => this.loadText;
}

describe('DiagramPersistenceHost', () => {
    let ctx: DiagramUITestContext;
    let fixture: ComponentFixture<PersistenceCmp>;
    let host: DiagramPersistenceHost;

    beforeEach(async () => {
        ctx = createDiagramUITestContext();
        await TestBed.configureTestingModule({ imports: [PersistenceCmp], providers: [provideZonelessChangeDetection()] }).compileComponents();
        fixture = TestBed.createComponent(PersistenceCmp);
        fixture.componentInstance.ctx = ctx;
        await settle(fixture);
        host = fixture.componentInstance.host();
    });

    afterEach(() => {
        fixture.destroy();
        ctx.dispose();
    });

    it('saves the exact checkpoint through the saver and clears the dirty flag', async () => {
        ctx.session.select(['a']);
        ctx.session.edit({ kind: 'duplicate' });

        expect(host.dirty()).toBe(true);

        await host.save();

        expect(fixture.componentInstance.saved).toHaveLength(1);
        expect(JSON.parse(fixture.componentInstance.saved[0]).nodes).toHaveLength(4);
        expect(host.state().status).toBe('saved');
        expect(host.message()).toBe('Saved.');
        expect(host.dirty()).toBe(false);

        ctx.session.edit({ kind: 'delete' });

        expect(host.dirty()).toBe(true);
    });

    it('loads what the loader returns as one undoable replacement', async () => {
        const next = JSON.parse(JSON.stringify(ctx.store.getSnapshot()));

        next.nodes = next.nodes.slice(0, 1);
        next.connectors = [];
        fixture.componentInstance.loadText = JSON.stringify(next);

        await host.load();

        expect(host.state().status).toBe('committed');
        expect(ctx.store.getSnapshot().nodes).toHaveLength(1);

        ctx.session.undo();

        expect(ctx.store.getSnapshot().nodes).toHaveLength(3);
    });

    it('round-trips: what was saved loads back', async () => {
        await host.save();
        ctx.session.select(['a', 'b', 'c']);
        ctx.session.edit({ kind: 'delete' });

        expect(ctx.store.getSnapshot().nodes).toHaveLength(0);

        fixture.componentInstance.loadText = fixture.componentInstance.saved[0];
        await host.load();

        expect(ctx.store.getSnapshot().nodes.map((n) => n.id)).toEqual(['a', 'b', 'c']);
    });

    it('keeps the model and offers a retry when an import is invalid', async () => {
        host.import('{ not json');

        expect(host.state().status).toBe('error');
        expect(host.message()).toContain('Failed');
        expect(host.canRetry()).toBe(true);
        expect(ctx.store.getSnapshot().nodes).toHaveLength(3);
    });

    it('imports valid native JSON', () => {
        const next = JSON.parse(JSON.stringify(ctx.store.getSnapshot()));

        next.nodes.pop();
        host.import(JSON.stringify(next));

        expect(ctx.store.getSnapshot().nodes).toHaveLength(2);
        expect(host.state().status).toBe('committed');
    });

    it('does nothing while read only', async () => {
        fixture.componentInstance.readOnly.set(true);
        await settle(fixture);
        await host.save();
        host.import('{}');

        expect(fixture.componentInstance.saved).toHaveLength(0);
        expect(host.state().status).toBe('idle');
    });

    it('reports a failing provider', async () => {
        fixture.componentInstance.loadText = 'nope';

        await host.load();

        expect(host.state().status).toBe('error');
    });
});

@Component({
    standalone: true,
    imports: [DiagramOutputHost],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `<p-diagram-output-host filename="out" [baseOptions]="base()" />`
})
class OutputCmp {
    readonly output = viewChild.required(DiagramOutputHost);
    readonly base = signal<Record<string, unknown>>({ padding: 8 });
}

describe('DiagramOutputHost', () => {
    let ctx: DiagramUITestContext;
    let fixture: ComponentFixture<OutputCmp>;
    let output: DiagramOutputHost;

    beforeEach(async () => {
        ctx = createDiagramUITestContext();
        await TestBed.configureTestingModule({ imports: [OutputCmp], providers: [provideZonelessChangeDetection(), ...ctx.providers] }).compileComponents();
        fixture = TestBed.createComponent(OutputCmp);
        await settle(fixture);
        output = fixture.componentInstance.output();
    });

    afterEach(() => {
        fixture.destroy();
        ctx.dispose();
    });

    it('owns the three transports', () => {
        expect(output.transportsReady()).toBe(true);
        expect(output.formatChoices().map((choice) => choice.value)).toEqual(['svg', 'png', 'jpeg', 'print']);
    });

    it('chooses the export options from the scope', async () => {
        expect(output.options()).toMatchObject({ padding: 8, scale: 1, pageIds: ['page'] });
        expect(output.options().selection).toBeUndefined();
        expect(output.outputScopeChoices().find((choice) => choice.value === 'selection')?.disabled).toBe(true);

        ctx.session.select(['a']);
        output.setScope('selection');
        await settle(fixture);

        expect(output.scope()).toBe('selection');
        expect(output.options().selection).toEqual({ ids: ['a'], descendants: true, edges: 'between-selected' });

        output.setScope('all');

        expect(output.options().pageIds).toEqual(['page']);
        expect(output.options().selection).toBeUndefined();
    });

    it('falls back to the page when the selection that backed the scope goes away', async () => {
        ctx.session.select(['a']);
        output.setScope('selection');
        await settle(fixture);
        ctx.session.select([]);
        await settle(fixture);

        expect(output.scope()).toBe('page');
    });

    it('does not offer all pages for a single image', () => {
        output.setScope('all');
        output.setFormat('png');

        expect(output.scope()).toBe('page');
        expect(output.outputScopeChoices().find((choice) => choice.value === 'all')?.disabled).toBe(true);
    });

    it('lets a chosen background override the base one, and keeps JPEG opaque', () => {
        expect(output.options().background).toBeUndefined();

        output.background.set('#112233');

        expect(output.options().background).toBe('#112233');

        output.setFormat('jpeg');
        output.background.set('transparent');

        expect(output.rasterOptions()).toEqual({ format: 'jpeg', background: '#ffffff' });
        expect(output.outputFilename()).toBe('out.jpg');
    });

    it('keeps the color scheme in step with the base options, including its removal', async () => {
        fixture.componentInstance.base.set({ padding: 8, colorScheme: 'dark' });
        await settle(fixture);

        expect(output.colorScheme()).toBe('dark');
        expect(output.options().colorScheme).toBe('dark');

        output.colorScheme.set(undefined);

        expect(output.options().colorScheme).toBeUndefined();

        fixture.componentInstance.base.set({ padding: 8 });
        await settle(fixture);

        expect(output.colorScheme()).toBeUndefined();
    });

    it('sets the paper and orientation of the print options', () => {
        output.paper.set('letter');
        output.orientation.set('landscape');

        expect(output.printOptions()).toMatchObject({ paper: { widthMm: 215.9, heightMm: 279.4 }, orientation: 'landscape', mode: 'fit' });
    });

    it('creates an SVG for the current page and reports it', async () => {
        await output.createOutput();

        const result = output.svgExport()!.result();

        expect(result?.ok).toBe(true);
        expect(result?.ok && result.value[0].svg).toContain('<svg');
        expect(output.status()).toBe('Output ready.');
    });

    it('writes the page chosen for an all-pages SVG into the file name', async () => {
        output.setScope('all');
        output.downloadPage.set('page');

        expect(output.outputFilename()).toBe('out-page.svg');
    });
});

@Component({
    standalone: true,
    imports: [DiagramPaletteUI, DiagramPaletteTarget],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <div pDiagramPaletteTarget #target="pDiagramPaletteTarget" layerId="layer" style="position: fixed; left: 0; top: 0; width: 400px; height: 300px"></div>
        <p-diagram-palette-ui [collection]="collection" [registry]="registry" [target]="target" />
    `
})
class PaletteCmp {
    readonly collection = createDiagramPaletteCollection(createDiagramLibraryPalette([createDiagramBasicLibrary()]));
    readonly registry = createDiagramSymbolRegistry();
    readonly release = registerDiagramPaletteSymbols(this.registry, this.collection.snapshot);
    readonly palette = viewChild.required(DiagramPaletteUI);
    readonly target = viewChild.required(DiagramPaletteTarget);
}

describe('Diagram palette', () => {
    let ctx: DiagramUITestContext;
    let fixture: ComponentFixture<PaletteCmp>;
    let palette: DiagramPaletteRoot;

    beforeEach(async () => {
        ctx = createDiagramUITestContext();
        await TestBed.configureTestingModule({ imports: [PaletteCmp], providers: [provideZonelessChangeDetection(), ...ctx.providers] }).compileComponents();
        fixture = TestBed.createComponent(PaletteCmp);
        document.body.appendChild(fixture.nativeElement);
        await settle(fixture);
        palette = fixture.componentInstance.palette().palette;
    });

    afterEach(() => {
        fixture.nativeElement.remove();
        fixture.destroy();
        fixture.componentInstance.release();
        ctx.dispose();
    });

    it('lists the items in groups and pages', () => {
        expect(palette.groups().map((group) => group.name)).toEqual(['Shapes', 'Arrows']);
        expect(palette.rows().length).toBeGreaterThan(5);
        expect(palette.rows()[0].thumbnail?.scene.nodes.length).toBe(1);
        expect(palette.pagination().pageCount).toBe(1);
        expect(palette.categoryChoices().length).toBe(3);
    });

    it('searches, filters by category and shows the empty state', async () => {
        palette.setQuery('diamond');

        expect(palette.rows().map((row) => row.item.id)).toEqual(['basic.diamond']);

        palette.setQuery('zzz');
        await settle(fixture);

        expect(palette.rows()).toHaveLength(0);
        expect(fixture.nativeElement.querySelector('.p-diagram-palette-empty').textContent).toContain('zzz');

        palette.setQuery('');
        palette.setCategory('Arrows');

        expect(palette.rows().map((row) => row.item.id)).toEqual(['basic.arrow-right']);
    });

    it('inserts at the visible center of the target as one undo step and selects the new shape', () => {
        const history = ctx.store.historySize;

        palette.insert('basic.ellipse');

        const nodes = ctx.store.getSnapshot().nodes;

        expect(nodes).toHaveLength(4);
        expect(ctx.store.historySize).toBe(history + 1);

        const created = nodes[3];

        expect(created.layerId).toBe('layer');
        expect(created.pageId).toBe('page');
        expect(ctx.session.getSnapshot().selectedIds).toEqual([created.id]);

        ctx.session.undo();

        expect(ctx.store.getSnapshot().nodes).toHaveLength(3);
    });

    it('inserts on a click of the item tile, a real p-button', async () => {
        const tile = fixture.nativeElement.querySelector('p-button.p-diagram-palette-item button') as HTMLButtonElement;

        expect(tile).not.toBeNull();

        tile.click();
        await settle(fixture);

        expect(ctx.store.getSnapshot().nodes).toHaveLength(4);
    });

    it('refuses an insertion into a locked layer and explains it', async () => {
        ctx.session.structure.execute({ kind: 'layer-update', id: 'layer', changes: { locked: true } });
        await settle(fixture);

        const history = ctx.store.historySize;

        palette.insert('basic.ellipse');
        await settle(fixture);

        expect(ctx.store.historySize).toBe(history);
        expect(ctx.store.getSnapshot().nodes).toHaveLength(3);
        expect(palette.rows().every((row) => row.disabled)).toBe(true);
        expect(palette.feedback().reasons.length).toBeGreaterThan(0);
    });

    it('drops an item where the pointer is released over the target, and cancels outside it', async () => {
        const target = fixture.componentInstance.target();
        const tile = fixture.nativeElement.querySelector('p-button.p-diagram-palette-item button') as HTMLButtonElement;
        const pointer = (type: string, x: number, y: number) => document.dispatchEvent(new PointerEvent(type, { pointerId: 7, clientX: x, clientY: y, bubbles: true, isPrimary: true, button: 0 }));
        const press = (x: number, y: number) => tile.dispatchEvent(new PointerEvent('pointerdown', { pointerId: 7, clientX: x, clientY: y, bubbles: true, isPrimary: true, button: 0 }));

        expect(target.contains(120, 90)).toBe(true);
        expect(target.contains(900, 900)).toBe(false);

        press(500, 500);
        pointer('pointermove', 300, 200);
        pointer('pointermove', 120, 90);
        await settle(fixture);

        expect(palette.ghost()?.inside).toBe(true);

        pointer('pointerup', 120, 90);
        await settle(fixture);

        expect(ctx.store.getSnapshot().nodes).toHaveLength(4);
        expect(palette.ghost()).toBeNull();

        press(500, 500);
        pointer('pointermove', 520, 520);
        pointer('pointerup', 900, 900);
        await settle(fixture);

        expect(ctx.store.getSnapshot().nodes).toHaveLength(4);
    });

    it('gives the destination from the layer input, falling back to a usable layer', () => {
        const target = fixture.componentInstance.target();

        expect(target.destination()).toEqual({ pageId: 'page', layerId: 'layer' });
        expect(target.center()).toEqual(ctx.session.screenToWorld({ x: 400, y: 300 }));
    });
});
