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
        id: 'DataAssociationDemo-document',
        pages: [{ id: 'process', name: 'Data Association', extensions: { primeuiNotation: bpmnEnvelope({ kind: 'process' }) } }],
        layers: [{ id: 'main', pageId: 'process', name: 'Process' }],
        nodes: [],
        connectors: []
    };
    const add = (id: string, name: string, data: DiagramBpmnNode, x: number, y: number, width = 140, height = 80, parentId?: string) =>
        doc.nodes.push(createDiagramBpmnNode(data, { id, pageId: 'process', layerId: 'main', bounds: { x, y, width, height }, ...(parentId ? { parentId } : {}) }, name, doc));
    const flow = (id: string, source: string, target: string, data: DiagramBpmnFlow = { ...scope, kind: 'sequence' }) => doc.connectors.push(createDiagramBpmnFlow(doc, id, source, target, data));

    doc.pages[0].extensions = {
        primeuiNotation: bpmnEnvelope({
            kind: 'process',
            dataCatalog: {
                version: 1,
                items: [{ id: 'invoice-type', structure: 'Invoice', isCollection: true }],
                definitions: [
                    { id: 'orders', kind: 'object', ...scope, name: 'Orders', itemDefinitionId: 'invoice-type' },
                    { id: 'archive', kind: 'store', name: 'Archive', itemDefinitionId: 'invoice-type', capacity: 1000 }
                ]
            }
        })
    };
    add('new', '', { ...scope, kind: 'dataReference', dataKind: 'object', definitionId: 'orders', state: 'new' }, 40, 65, 48, 60);
    add('work', 'Review invoices', { ...scope, kind: 'task', task: 'user', io: { inputs: [{ id: 'request', itemDefinitionId: 'invoice-type' }], outputs: [{ id: 'result', itemDefinitionId: 'invoice-type' }] } }, 230, 65, 170, 100);
    add('approved', '', { ...scope, kind: 'dataReference', dataKind: 'object', definitionId: 'orders', state: 'approved' }, 520, 65, 48, 60);
    flow('read', 'new', 'work', { ...scope, kind: 'dataAssociation', direction: 'input', ioId: 'request' });
    flow('write', 'work', 'approved', { ...scope, kind: 'dataAssociation', direction: 'output', ioId: 'result' });
    add('store-ref', '', { ...scope, kind: 'dataReference', dataKind: 'store', definitionId: 'archive' }, 270, 280, 58, 65);
    flow('store', 'work', 'store-ref', { ...scope, kind: 'dataAssociation', direction: 'output', ioId: 'result' });
    add('process-in', 'Batch', { ...scope, kind: 'dataInput', name: 'Batch', itemDefinitionId: 'invoice-type' }, 40, 280, 48, 60);
    add('process-out', 'Completed', { ...scope, kind: 'dataOutput', name: 'Completed', itemDefinitionId: 'invoice-type' }, 520, 280, 48, 60);
    flow('pi', 'process-in', 'work', { ...scope, kind: 'dataAssociation', direction: 'input', ioId: 'request' });
    flow('po', 'work', 'process-out', { ...scope, kind: 'dataAssociation', direction: 'output', ioId: 'result' });

    return doc;
}

@Component({
    selector: 'diagram-bpmn-data-and-groups-edit-local-io-and-associations-doc',
    imports: [AppCode, AppDocSectionText, DiagramDemoControlRow, DiagramModule, DiagramBpmnRoot, DiagramBpmnInspectorUI, DiagramCommandGroupUI, FormsModule, ButtonDirective, Select, ToggleSwitch],
    standalone: true,
    template: `
        <app-docsectiontext>
            <p>Select Review invoices to edit its IO. <b>Rename request IO</b> remaps the input association atomically, and <b>Try clearing referenced IO</b> is rejected until the associations are repaired or removed.</p>
        </app-docsectiontext>
        <div class="card p-0! overflow-hidden">
            <p-diagram-root [navigationOptions]="{ fitMaxZoom: 1.15 }" [store]="store()" pageId="process" [symbols]="registry" [editingOptions]="editingOptions()"
                ><p-diagram-bpmn-root [showDefaultStatus]="false">
                    <diagram-demo-control-row class="controls p-4 flex flex-wrap gap-3 items-end min-w-0" role="group" aria-label="Data Association editing">
                        <label class="grid flex-col gap-1 max-w-full min-w-0 text-sm leading-normal max-[600px]:[flex:1_1_11rem]" for="dataassociation-control-1"
                            ><span id="dataassociation-control-1-label">Entity</span
                            ><p-select
                                ariaLabelledBy="dataassociation-control-1-label"
                                inputId="dataassociation-control-1"
                                class="w-44 max-w-full max-[600px]:w-full"
                                ariaLabel="Data Association element"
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

                        <div class="actions flex flex-wrap gap-2 items-end min-w-0">
                            <button pButton type="button" (click)="rename()" [disabled]="readOnly() || bpmn()?.busy()">Rename request IO</button
                            ><button pButton type="button" (click)="clear()" [disabled]="readOnly() || bpmn()?.busy()">Try clearing referenced IO</button>
                        </div>
                    </diagram-demo-control-row>
                    <diagram-demo-control-row class="view-controls px-4 pt-0 pb-4 flex flex-wrap gap-3 items-end min-w-0 max-[600px]:w-full" role="group" aria-label="View and history">
                        <button pButton severity="secondary" type="button" [outlined]="true" (click)="fit()">Fit</button><button pButton severity="secondary" type="button" [outlined]="true" (click)="restart()">Restart example</button
                        ><p-diagram-command-group-ui label="History" [commandIds]="['undo', 'redo']" />
                        <label class="grid flex-col gap-1 max-w-full min-w-0 text-sm leading-normal" for="data-association-demo-readonly" id="dataassociation-control-2-label"
                            >Read only<p-toggleswitch inputId="data-association-demo-readonly" [ngModel]="readOnly()" (ngModelChange)="readOnly.set($event)"
                        /></label>
                    </diagram-demo-control-row>
                    <p class="lesson px-4 pt-0 pb-4 m-0 leading-normal wrap-anywhere">
                        Select Review invoices for local IO. Select a dotted association to change its IO ID. Rename request atomically to update the input association; removing referenced IO rejects.
                    </p>
                    <p-diagram-viewport
                        style="background: var(--p-diagram-editor-canvas); color: var(--p-diagram-text)"
                        class="min-w-0 min-h-[560px]! text-sm leading-[1.4] max-[600px]:min-h-[420px]!"
                        [autoFit]="true"
                        [virtualization]="detailAtAllZooms"
                        label="Data Association canvas"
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
            <p>Select a dotted association to edit its owner-local IO ID. Process inputs and outputs are separate paper-fold nodes at process or lane level.</p>
        </app-docsectiontext>
        <app-docsectiontext>
            <p>
                <i>editor.setIO(id, io?)</i> sets or clears the local IO, and <i>renameIO(id, oldId, newId)</i> updates the associations in the same transaction. Data associations name an explicit local <i>ioId</i>, not the ID of the activity body.
                An input runs from a data reference or process input to the owner, and an output runs from the owner to a reference or process output. The item-definition identity and the collection status must match, and two omitted item definitions
                mean unspecified types. Associations stay in one process and scope and have one source and one target.
            </p>
        </app-docsectiontext>
    `,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class BpmnDataAndGroupsEditLocalIoAndAssociationsDoc {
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
        previous.dispose();
    }
    rename() {
        this.bpmn()!.run((e) => e.renameIO('work', 'request', 'request-renamed'));
    }
    clear() {
        this.bpmn()!.run((e) => e.setIO('work'));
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
