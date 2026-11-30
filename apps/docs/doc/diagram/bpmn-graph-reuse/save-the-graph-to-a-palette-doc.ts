import { ChangeDetectionStrategy, Component, DestroyRef, afterRenderEffect, effect, computed, inject, signal, viewChild } from '@angular/core';
import { FormsModule } from '@angular/forms';
import {
    DiagramBpmnEditor,
    DiagramBpmnRoot,
    DiagramCommandGroupUI,
    DiagramModule,
    DiagramPaletteTarget,
    DiagramPaletteUI,
    DiagramRoot,
    bpmnEnvelope,
    captureDiagramPaletteItem,
    createDiagramBpmnLibrary,
    createDiagramBpmnModule,
    createDiagramPaletteCollection,
    createDiagramSession,
    createDiagramStore,
    createDiagramSymbolRegistry,
    parseDiagramPalette,
    readDiagramBpmn,
    serializeDiagramPalette
} from '@openng/optimus-ui/diagram';
import type { DiagramConnectionRequest, DiagramModel, DiagramReadonly, DiagramStore } from '@openng/optimus-ui/types/diagram';
import { DiagramDemoControlRow } from '@/doc/diagram/shared/diagram-demo-control-row';
import { ButtonDirective } from '@openng/optimus-ui/button';
import { ToggleSwitch } from '@openng/optimus-ui/toggleswitch';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

function create(source: boolean) {
    const scope = { processId: 'process', scopeId: 'process' };
    const model: DiagramModel = {
        schemaVersion: 1,
        id: source ? 'source-document' : 'destination-document',
        pages: [
            {
                id: 'process',
                name: 'Orders',
                extensions: {
                    primeuiNotation: bpmnEnvelope({
                        kind: 'process',
                        ...(source
                            ? {
                                  dataCatalog: { version: 1, items: [{ id: 'order-type', structure: 'Order', isCollection: true }], definitions: [{ id: 'order', kind: 'object', name: 'Orders', itemDefinitionId: 'order-type', ...scope }] },
                                  categoryCatalog: { version: 1, categories: [{ id: 'review', name: 'Review', values: [{ id: 'priority', value: 'Priority', memberIds: [] }] }] }
                              }
                            : {})
                    })
                }
            }
        ],
        layers: [{ id: 'main', pageId: 'process', name: 'Main' }],
        nodes: [],
        connectors: []
    };
    const result = createDiagramStore(model, { notationModules: [createDiagramBpmnModule()] });

    if (result.ok === false) throw Error(JSON.stringify(result.diagnostics));

    const store = result.value;

    if (source) {
        const session = createDiagramSession(store, 'process'),
            editor = new DiagramBpmnEditor(store, session);

        const check = (result: { status: string; diagnostics: unknown }) => {
            if (result.status !== 'committed') throw Error(JSON.stringify(result));
        };

        for (const [id, x, y] of [
            ['orders', 45, 90],
            ['approved', 395, 90]
        ] as const)
            check(editor.create({ ...scope, kind: 'dataReference', dataKind: 'object', definitionId: 'order', state: id === 'approved' ? 'approved' : 'new' }, { id, pageId: 'process', layerId: 'main', bounds: { x, y, width: 48, height: 60 } }));
        check(
            editor.create(
                { ...scope, kind: 'task', task: 'user', io: { inputs: [{ id: 'request', itemDefinitionId: 'order-type' }], outputs: [{ id: 'result', itemDefinitionId: 'order-type' }] } },
                { id: 'review', pageId: 'process', layerId: 'main', bounds: { x: 195, y: 80, width: 130, height: 80 } },
                'Review orders'
            )
        );
        check(editor.connect('input', 'orders', 'review', { ...scope, kind: 'dataAssociation', direction: 'input', ioId: 'request' }));
        check(editor.connect('output', 'review', 'approved', { ...scope, kind: 'dataAssociation', direction: 'output', ioId: 'result' }));
        check(editor.create({ ...scope, kind: 'group', categoryValueId: 'priority' }, { id: 'frame', pageId: 'process', layerId: 'main', bounds: { x: 15, y: 35, width: 470, height: 170 } }));
        check(editor.setCategoryCatalog('process', { version: 1, categories: [{ id: 'review', name: 'Review', values: [{ id: 'priority', value: 'Priority', memberIds: ['orders', 'review', 'approved'] }] }] }));
        session.dispose();
    }

    const completed = JSON.parse(JSON.stringify(store.getSnapshot())) as DiagramModel;

    store.dispose();
    const fresh = createDiagramStore(completed, { notationModules: [createDiagramBpmnModule()] });

    if (fresh.ok === false) throw Error(JSON.stringify(fresh.diagnostics));

    return fresh.value;
}

function summary(store: DiagramStore) {
    const doc = store.getSnapshot(),
        page = readDiagramBpmn(doc.pages[0]);

    if (page?.kind !== 'process') return '';

    return `${doc.nodes.length} nodes · ${doc.connectors.length} associations · ${page.dataCatalog?.definitions.length ?? 0} definitions · ${page.dataCatalog?.items.length ?? 0} types · ${page.categoryCatalog?.categories.flatMap((c) => c.values).length ?? 0} category values · ${page.categoryCatalog?.categories.flatMap((c) => c.values.flatMap((v) => v.memberIds)).length ?? 0} memberships`;
}

@Component({
    selector: 'diagram-bpmn-graph-reuse-save-the-graph-to-a-palette-doc',
    imports: [AppCode, AppDocSectionText, DiagramDemoControlRow, DiagramModule, DiagramBpmnRoot, DiagramCommandGroupUI, FormsModule, ButtonDirective, ToggleSwitch, DiagramPaletteUI, DiagramPaletteTarget],
    standalone: true,
    template: `
        <app-docsectiontext>
            <p>Select the source graph and use <b>Save selection to palette</b>. The demo captures, serializes and parses the item instead of retaining a live editor object.</p>
        </app-docsectiontext>
        <div class="card p-0! overflow-hidden">
            <div class="controls p-4 flex flex-wrap gap-3 items-end min-w-0" role="group" aria-label="Reuse graph">
                <button pButton severity="secondary" type="button" [outlined]="true" (click)="restart()">Restart example</button><button pButton type="button" (click)="select()">Select source graph</button
                ><button pButton type="button" (click)="save()">Save selection to palette</button>
            </div>
            <p class="lesson px-4 pt-0 pb-4 m-0 leading-normal wrap-anywhere">Capture the complete source graph, then choose Review graph in the destination palette. Serialization preserves the fragment and its required metadata.</p>

            <p-diagram-root [navigationOptions]="{ fitMaxZoom: 1.15 }" [store]="source()" pageId="process" [symbols]="registry" #sourceRoot="pDiagramRoot"
                ><p-diagram-bpmn-root [showDefaultStatus]="false">
                    <div class="controls p-4 flex flex-wrap gap-3 items-end min-w-0">
                        <strong class="text-sm font-semibold leading-[1.35] wrap-anywhere">Source</strong><button pButton severity="secondary" type="button" [outlined]="true" (click)="sourceRoot.session().fit()">Fit source</button
                        ><p-diagram-command-group-ui label="Source history" [commandIds]="['undo', 'redo']" />
                    </div>
                    <p-diagram-viewport
                        style="background: var(--p-diagram-editor-canvas); color: var(--p-diagram-text)"
                        class="min-h-[560px]! text-sm leading-[1.4] max-[600px]:min-h-[420px]!"
                        [autoFit]="true"
                        [virtualization]="detailAtAllZooms"
                        label="Source review graph"
                    />
                    <p class="summary px-4 py-0 leading-normal wrap-anywhere">{{ sourceSummary() }}</p></p-diagram-bpmn-root
                ></p-diagram-root
            >
            <p-diagram-root [navigationOptions]="{ fitMaxZoom: 1.15 }" [store]="destination()" pageId="process" [symbols]="registry" [editingOptions]="editingOptions()" [connectionOptions]="connectionOptions()" #destinationRoot="pDiagramRoot"
                ><p-diagram-bpmn-root [showDefaultStatus]="false">
                    <diagram-demo-control-row class="controls p-4 flex flex-wrap gap-3 items-end min-w-0">
                        <strong class="text-sm font-semibold leading-[1.35] wrap-anywhere">Destination</strong><button pButton type="button" (click)="accept(true)" [disabled]="!pending()">Approve insertion</button
                        ><button pButton severity="secondary" type="button" [outlined]="true" (click)="accept(false)" [disabled]="!pending()">Reject insertion</button
                        ><button pButton severity="secondary" type="button" [outlined]="true" (click)="destinationRoot.session().fit()">Fit destination</button
                        ><p-diagram-command-group-ui label="Destination history" [commandIds]="['undo', 'redo']" /><label
                            class="grid gap-1 items-center min-w-0 max-w-full text-sm leading-normal max-[600px]:[flex:1_1_11rem]"
                            id="savedpalettegraph-control-1-label"
                            for="savedpalettegraph-control-1"
                            >Read only<p-toggleswitch inputId="savedpalettegraph-control-1" ariaLabel="Destination read only" [ngModel]="locked()" (ngModelChange)="locked.set($event)"
                        /></label>
                    </diagram-demo-control-row>
                    <p-diagram-viewport
                        style="background: var(--p-diagram-editor-canvas); color: var(--p-diagram-text)"
                        class="min-h-[560px]! text-sm leading-[1.4] max-[600px]:min-h-[420px]!"
                        [autoFit]="true"
                        [virtualization]="detailAtAllZooms"
                        pDiagramPaletteTarget
                        #drop="pDiagramPaletteTarget"
                        layerId="main"
                        label="Destination review graph"
                    />
                    <p-diagram-palette-ui style="max-height: 240px" class="block overflow-auto" [collection]="palette" [registry]="registry" [target]="drop" title="Saved graphs" />
                    <p class="summary px-4 py-0 leading-normal wrap-anywhere">{{ destinationSummary() }}</p></p-diagram-bpmn-root
                ></p-diagram-root
            >
            <p class="feedback px-4 py-3 m-0 leading-normal wrap-anywhere max-h-24 overflow-auto text-sm" role="status">{{ status() }}</p>
        </div>
        <app-code></app-code>
        <app-docsectiontext>
            <p>Choose Review graph in the destination palette by click, Enter or Space, or by drag placement, then approve it. It uses the same graph and metadata transaction and the same destination history.</p>
        </app-docsectiontext>
        <app-docsectiontext>
            <p>
                <i>captureDiagramPaletteItem(store, registry, metadata, selectedIds)</i> captures the selected records and their supporting symbols. <i>serializeDiagramPalette</i> and <i>parseDiagramPalette</i> round-trip the inert saved content.
                <i>DiagramPaletteCollection.replace</i> installs it, and the destination target supplies the page, layer and parent geometry. Native whole-model JSON remains the path for saving the entire model.
            </p>
        </app-docsectiontext>
    `,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class BpmnGraphReuseSaveTheGraphToAPaletteDoc {
    readonly detailAtAllZooms = { overviewZoom: 0 };
    readonly source = signal(create(true));
    readonly destination = signal(create(false));
    readonly registry = createDiagramSymbolRegistry();
    readonly palette = createDiagramPaletteCollection({ format: 'primeui.diagram.palette', version: 1, id: 'saved', name: 'Saved graphs', items: [], symbols: [] });
    readonly sourceRoot = viewChild<DiagramRoot>('sourceRoot');
    readonly destinationRoot = viewChild<DiagramRoot>('destinationRoot');
    readonly sourceSummary = signal(summary(this.source()));
    readonly destinationSummary = signal(summary(this.destination()));
    readonly status = signal('Select the source graph to begin.');
    readonly locked = signal(false);
    readonly editingOptions = computed(() => ({ readOnly: this.locked() }));
    readonly connectionOptions = computed(() => ({ requireApproval: true, onApprovalRequest: this.approval }));
    readonly pending = signal<DiagramReadonly<DiagramConnectionRequest> | null>(null);
    readonly approval = (request: DiagramReadonly<DiagramConnectionRequest>) => {
        this.status.set('Insertion requested');
        this.pending.set(request);
    };
    restart() {
        const source = this.source(),
            destination = this.destination();

        this.pending.set(null);
        this.source.set(create(true));
        this.destination.set(create(false));
        this.locked.set(false);
        this.palette.replace({ format: 'primeui.diagram.palette', version: 1, id: 'saved', name: 'Saved graphs', items: [], symbols: [] });
        source.dispose();
        destination.dispose();
        this.status.set('Select the source graph to begin.');
    }
    select() {
        this.sourceRoot()!
            .session()
            .select(
                this.source()
                    .getSnapshot()
                    .nodes.map((n) => n.id)
            );
        this.status.set('Source graph selected.');
    }
    accept(accepted: boolean) {
        const request = this.pending();

        if (!request) return;

        this.pending.set(null);
        const session = this.destinationRoot()!.session();

        session.connections.resolve(request.id, accepted);
        const state = session.connections.getSnapshot();

        this.status.set(state.diagnostics[0]?.message ?? state.status);
        session.fit();
    }
    save() {
        try {
            const captured = captureDiagramPaletteItem(
                this.source(),
                this.registry,
                {
                    id: 'review-graph',
                    name: 'Review graph',
                    description: 'Typed order review with category members',
                    category: 'Saved',
                    keywords: ['orders']
                },
                this.sourceRoot()!.session().getSnapshot().selectedIds
            );

            this.palette.replace(parseDiagramPalette(serializeDiagramPalette({ format: 'primeui.diagram.palette', version: 1, id: 'saved', name: 'Saved graphs', items: [captured.item], symbols: captured.symbols })));
            this.status.set('Review graph saved. Choose it in the destination palette.');
        } catch (error) {
            this.status.set(error instanceof Error ? error.message : 'Save failed.');
        }
    }
    constructor() {
        for (const symbol of createDiagramBpmnLibrary().symbols) this.registry.register(symbol);
        afterRenderEffect((onCleanup) => {
            const root = this.destinationRoot();

            if (root)
                onCleanup(
                    root.session().connections.subscribe((state) => {
                        if (!['pending-approval', 'accepted'].includes(state.status)) {
                            if (this.pending()) this.status.set(state.status === 'stale' ? 'Insertion cancelled because the diagram changed. Try again.' : (state.diagnostics[0]?.message ?? state.status));

                            this.pending.set(null);
                        }
                    })
                );
        });
        effect((onCleanup) => {
            const source = this.source(),
                destination = this.destination();

            this.sourceSummary.set(summary(source));
            this.destinationSummary.set(summary(destination));
            onCleanup(source.subscribeCommits(() => this.sourceSummary.set(summary(source))));
            onCleanup(destination.subscribeCommits(() => this.destinationSummary.set(summary(destination))));
        });

        inject(DestroyRef).onDestroy(() => {
            this.palette.dispose();
            this.registry.dispose();
            this.source().dispose();
            this.destination().dispose();
        });
    }
}
