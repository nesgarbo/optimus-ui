import { ChangeDetectionStrategy, Component, DestroyRef, computed, effect, inject, signal, viewChild } from '@angular/core';
import { FormsModule } from '@angular/forms';
import {
    DiagramBpmnInspectorUI,
    DiagramBpmnRoot,
    DiagramCommandGroupUI,
    DiagramModule,
    DiagramRoot,
    bpmnEnvelope,
    createDiagramBpmnFlow,
    createDiagramBpmnLibrary,
    createDiagramBpmnModule,
    createDiagramBpmnNode,
    createDiagramStore,
    createDiagramSymbolRegistry
} from '@openng/optimus-ui/diagram';
import type { DiagramBpmnFlow, DiagramBpmnNode, DiagramModel } from '@openng/optimus-ui/types/diagram';
import { DiagramDemoControlRow } from '@/doc/diagram/shared/diagram-demo-control-row';
import { ButtonDirective } from '@openng/optimus-ui/button';
import { Select } from '@openng/optimus-ui/select';
import { ToggleSwitch } from '@openng/optimus-ui/toggleswitch';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

function model(): DiagramModel {
    const scope = { processId: 'process', scopeId: 'process' };
    const doc: DiagramModel = {
        schemaVersion: 1,
        id: 'TypedFlowDemo-document',
        pages: [{ id: 'process', name: 'Typed Flow', extensions: { primeuiNotation: bpmnEnvelope({ kind: 'process' }) } }],
        layers: [{ id: 'main', pageId: 'process', name: 'Process' }],
        nodes: [],
        connectors: []
    };
    const add = (id: string, name: string, data: DiagramBpmnNode, x: number, y: number, width = 140, height = 80, parentId?: string) =>
        doc.nodes.push(createDiagramBpmnNode(data, { id, pageId: 'process', layerId: 'main', bounds: { x, y, width, height }, ...(parentId ? { parentId } : {}) }, name, doc));
    const flow = (id: string, source: string, target: string, data: DiagramBpmnFlow = { ...scope, kind: 'sequence' }) => doc.connectors.push(createDiagramBpmnFlow(doc, id, source, target, data));

    add('start', 'Received', { ...scope, kind: 'event', position: 'start', trigger: 'message' }, 35, 90, 40, 40);
    add('review', 'Review order', { ...scope, kind: 'task', task: 'user' }, 140, 70);
    add('end', 'Complete', { ...scope, kind: 'event', position: 'end', trigger: 'none' }, 355, 90, 40, 40);
    add('note', 'Check stock', { ...scope, kind: 'annotation' }, 160, 240, 180, 70);
    flow('review-complete', 'review', 'end');

    return doc;
}

@Component({
    selector: 'diagram-bpmn-basics-author-a-flow-deliberately-doc',
    imports: [AppCode, AppDocSectionText, DiagramDemoControlRow, DiagramModule, DiagramBpmnRoot, DiagramBpmnInspectorUI, DiagramCommandGroupUI, FormsModule, ButtonDirective, Select, ToggleSwitch],
    standalone: true,
    template: `
        <app-docsectiontext>
            <p>Create a typed sequence from Received to Review order, choose Complete and reconnect the target, then add the annotation association separately. Each successful change is a single Undo operation.</p>
        </app-docsectiontext>
        <div class="card p-0! overflow-hidden">
            <p-diagram-root [navigationOptions]="{ fitMaxZoom: 1.15 }" [store]="store()" pageId="process" [symbols]="registry" [editingOptions]="editingOptions()"
                ><p-diagram-bpmn-root [showDefaultStatus]="false">
                    <diagram-demo-control-row class="controls p-4 flex flex-wrap gap-3 items-end min-w-0" role="group" aria-label="Typed Flow editing">
                        <label class="grid flex-col gap-1 max-w-full min-w-0 text-sm leading-normal max-[600px]:[flex:1_1_11rem]" for="typedflow-control-1"
                            ><span id="typedflow-control-1-label">Entity</span
                            ><p-select
                                ariaLabelledBy="typedflow-control-1-label"
                                inputId="typedflow-control-1"
                                class="w-44 max-w-full max-[600px]:w-full"
                                ariaLabel="Typed Flow element"
                                [options]="entities()"
                                optionLabel="label"
                                optionValue="id"
                                [showClear]="true"
                                [filter]="true"
                                [ngModel]="selected()"
                                (ngModelChange)="select($event)"
                                placeholder="Choose an element"
                                appendTo="body"
                        /></label>

                        <label class="grid flex-col gap-1 max-w-full min-w-0 text-sm leading-normal max-[600px]:[flex:1_1_11rem]" for="typedflow-control-2"
                            ><span id="typedflow-control-2-label">Sequence target</span
                            ><p-select
                                ariaLabelledBy="typedflow-control-2-label"
                                inputId="typedflow-control-2"
                                class="w-44 max-w-full max-[600px]:w-full"
                                ariaLabel="Sequence target"
                                [options]="targets"
                                optionLabel="label"
                                optionValue="id"
                                [ngModel]="target()"
                                (ngModelChange)="target.set($event)"
                                appendTo="body"
                        /></label>
                        <div class="actions flex flex-wrap gap-2 items-end min-w-0">
                            <button pButton type="button" (click)="connect()" [disabled]="readOnly() || bpmn()?.busy() || hasFlow()">Create sequence</button
                            ><button pButton severity="secondary" type="button" [outlined]="true" (click)="reconnect()" [disabled]="readOnly() || bpmn()?.busy() || !hasFlow()">Reconnect target</button
                            ><button pButton severity="secondary" type="button" [outlined]="true" (click)="associate()" [disabled]="readOnly() || bpmn()?.busy() || hasAssociation()">Add annotation association</button>
                        </div>
                    </diagram-demo-control-row>
                    <diagram-demo-control-row class="view-controls px-4 pt-0 pb-4 flex flex-wrap gap-3 items-end min-w-0 max-[600px]:w-full" role="group" aria-label="View and history">
                        <button pButton severity="secondary" type="button" [outlined]="true" (click)="fit()">Fit</button><button pButton severity="secondary" type="button" [outlined]="true" (click)="restart()">Restart example</button
                        ><p-diagram-command-group-ui label="History" [commandIds]="['undo', 'redo']" />
                        <label class="grid flex-col gap-1 max-w-full min-w-0 text-sm leading-normal" for="typed-flow-demo-readonly" id="typedflow-control-3-label"
                            >Read only<p-toggleswitch inputId="typed-flow-demo-readonly" [ngModel]="readOnly()" (ngModelChange)="readOnly.set($event)"
                        /></label>
                    </diagram-demo-control-row>
                    <p class="lesson px-4 pt-0 pb-4 m-0 leading-normal wrap-anywhere">
                        Create a typed sequence from Received to Review order. Choose Complete and reconnect its target. Add the annotation association separately. Each successful change has one Undo operation.
                    </p>
                    <p-diagram-viewport
                        style="background: var(--p-diagram-editor-canvas); color: var(--p-diagram-text)"
                        class="min-w-0 min-h-[560px]! text-sm leading-[1.4] max-[600px]:min-h-[420px]!"
                        [autoFit]="true"
                        [virtualization]="detailAtAllZooms"
                        label="Typed Flow canvas"
                    />
                    <div class="feedback px-4 py-3 m-0 wrap-anywhere max-h-24 overflow-auto text-sm leading-normal" role="status">
                        {{ bpmn()?.status() }} · revision {{ revision() }} · {{ bpmn()?.review().warnings.length ?? 0 }} completeness warnings
                    </div>

                    <section class="demo-inspector p-4 min-w-0" aria-label="Edit selected element">
                        <h3 class="demo-section-title mx-0 mt-0 mb-2 text-sm font-semibold leading-normal">Edit selected element</h3>
                        <p-diagram-bpmn-inspector-ui />
                    </section> </p-diagram-bpmn-root
            ></p-diagram-root>
        </div>
        <app-code></app-code>
        <app-docsectiontext>
            <p>
                Choose Review order and <b>Create sequence</b>. Choose Complete and <b>Reconnect target</b>, then Undo to restore the former endpoint. <b>Add annotation association</b> connects Check stock to Review order with explicit association
                semantics. The source uses <i>bpmn.connect</i> and <i>bpmn.reconnect</i> with the actual scope and flow union. A generic drag connection does not infer BPMN metadata: supply a typed flow through this path, or configure your
                application connection factory deliberately.
            </p>
        </app-docsectiontext>
    `,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class BpmnBasicsAuthorAFlowDeliberatelyDoc {
    readonly detailAtAllZooms = { overviewZoom: 0 };
    readonly registry = createDiagramSymbolRegistry();

    readonly store = signal(this.create());
    readonly snapshot = signal(this.store().getSnapshot());
    readonly revision = signal(0);
    readonly root = viewChild(DiagramRoot);
    readonly bpmn = viewChild(DiagramBpmnRoot);
    readonly readOnly = signal(false);
    readonly editingOptions = computed(() => ({ readOnly: this.readOnly() }));
    readonly entities = computed(() => [...this.snapshot().nodes, ...this.snapshot().connectors].filter((e) => e.pageId === 'process').map((e) => ({ id: e.id, label: e.labels[0]?.text || e.id })));
    readonly selected = computed(() => this.root()?.interaction().selectedIds[0] ?? null);
    private create() {
        const result = createDiagramStore(model(), { notationModules: [createDiagramBpmnModule()] });

        if (result.ok === false) throw Error(JSON.stringify(result.diagnostics));

        return result.value;
    }
    select(id: string | null) {
        this.root()
            ?.session()
            .select(id ? [id] : []);
    }
    fit() {
        this.root()?.session().fit();
    }
    restart() {
        const previous = this.store();

        this.store.set(this.create());
        this.readOnly.set(false);
        this.target.set('review');
        previous.dispose();
    }

    readonly target = signal('review');
    readonly targets = [
        { id: 'review', label: 'Review order' },
        { id: 'end', label: 'Complete' }
    ];
    readonly hasFlow = computed(() => this.snapshot().connectors.some((e) => e.id === 'arrival'));
    readonly hasAssociation = computed(() => this.snapshot().connectors.some((e) => e.id === 'note-association'));
    connect() {
        this.bpmn()!.connect('arrival', 'start', this.target(), { kind: 'sequence', processId: 'process', scopeId: 'process' });
    }
    reconnect() {
        this.bpmn()!.reconnect('arrival', 'target', this.target());
    }
    associate() {
        this.bpmn()!.connect('note-association', 'note', 'review', { kind: 'association', direction: 'none', processId: 'process', scopeId: 'process' });
    }
    constructor() {
        for (const symbol of createDiagramBpmnLibrary().symbols) this.registry.register(symbol);
        effect((onCleanup) => {
            const store = this.store();

            this.snapshot.set(store.getSnapshot());
            this.revision.set(store.revision);
            onCleanup(
                store.subscribeCommits(() => {
                    this.snapshot.set(store.getSnapshot());
                    this.revision.set(store.revision);
                })
            );
        });
        inject(DestroyRef).onDestroy(() => {
            this.registry.dispose();
            this.store().dispose();
        });
    }
}
