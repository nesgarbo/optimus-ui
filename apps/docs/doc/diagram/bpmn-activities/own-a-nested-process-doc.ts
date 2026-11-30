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
    createDiagramSymbolRegistry,
    readDiagramBpmn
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
        id: 'NestedSubprocessDemo-document',
        pages: [{ id: 'process', name: 'Nested Subprocess', extensions: { primeuiNotation: bpmnEnvelope({ kind: 'process' }) } }],
        layers: [{ id: 'main', pageId: 'process', name: 'Process' }],
        nodes: [],
        connectors: []
    };
    const add = (id: string, name: string, data: DiagramBpmnNode, x: number, y: number, width = 140, height = 80, parentId?: string) =>
        doc.nodes.push(createDiagramBpmnNode(data, { id, pageId: 'process', layerId: 'main', bounds: { x, y, width, height }, ...(parentId ? { parentId } : {}) }, name, doc));
    const flow = (id: string, source: string, target: string, data: DiagramBpmnFlow = { ...scope, kind: 'sequence' }) => doc.connectors.push(createDiagramBpmnFlow(doc, id, source, target, data));

    add('sub', 'Check order', { ...scope, kind: 'subprocess', subprocess: 'ordinary', collapsed: false }, 35, 35, 520, 240);
    const inner = { ...scope, scopeId: 'sub' };

    add('start', 'Start', { ...inner, kind: 'event', position: 'start', trigger: 'none' }, 30, 85, 36, 36, 'sub');
    add('work', 'Check stock', { ...inner, kind: 'task', task: 'service' }, 140, 65, 140, 80, 'sub');
    add('end', 'Done', { ...inner, kind: 'event', position: 'end', trigger: 'none' }, 385, 85, 36, 36, 'sub');
    flow('inner-in', 'start', 'work', { ...inner, kind: 'sequence' });
    flow('inner-out', 'work', 'end', { ...inner, kind: 'sequence' });
    add('outside', 'Outside scope', { ...scope, kind: 'task', task: 'manual' }, 80, 330);

    return doc;
}

@Component({
    selector: 'diagram-bpmn-activities-own-a-nested-process-doc',
    imports: [AppCode, AppDocSectionText, DiagramDemoControlRow, DiagramModule, DiagramBpmnRoot, DiagramBpmnInspectorUI, DiagramCommandGroupUI, FormsModule, ButtonDirective, Select, ToggleSwitch],
    standalone: true,
    template: `
        <app-docsectiontext>
            <p>
                A subprocess owns the records inside it. This focused example intentionally leaves the outer subprocess and the Outside scope task unconnected. Their missing incoming and outgoing sequence flows produce completeness warnings, while
                the inner Start, Check stock and Done process is connected. These warnings allow unfinished authoring and do not mean the demo failed.
            </p>
        </app-docsectiontext>
        <div class="card p-0! overflow-hidden">
            <p-diagram-root [navigationOptions]="{ fitMaxZoom: 1.15 }" [store]="store()" pageId="process" [symbols]="registry" [editingOptions]="editingOptions()"
                ><p-diagram-bpmn-root [showDefaultStatus]="false">
                    <diagram-demo-control-row class="controls p-4 flex flex-wrap gap-3 items-end min-w-0" role="group" aria-label="Nested Subprocess editing">
                        <label class="grid flex-col gap-1 max-w-full min-w-0 text-sm leading-normal max-[600px]:[flex:1_1_11rem]" for="nestedsubprocess-control-1"
                            ><span id="nestedsubprocess-control-1-label">Entity</span
                            ><p-select
                                ariaLabelledBy="nestedsubprocess-control-1-label"
                                inputId="nestedsubprocess-control-1"
                                class="w-44 max-w-full max-[600px]:w-full"
                                ariaLabel="Nested Subprocess element"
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
                            <button pButton type="button" (click)="collapse()" [disabled]="readOnly() || bpmn()?.busy()">Toggle collapse</button
                            ><button pButton type="button" (click)="moveOut()" [disabled]="readOnly() || bpmn()?.busy()">Try moving child out</button>
                        </div>
                    </diagram-demo-control-row>
                    <diagram-demo-control-row class="view-controls px-4 pt-0 pb-4 flex flex-wrap gap-3 items-end min-w-0 max-[600px]:w-full" role="group" aria-label="View and history">
                        <button pButton severity="secondary" type="button" [outlined]="true" (click)="fit()">Fit</button><button pButton severity="secondary" type="button" [outlined]="true" (click)="restart()">Restart example</button
                        ><p-diagram-command-group-ui label="History" [commandIds]="['undo', 'redo']" />
                        <label class="grid flex-col gap-1 max-w-full min-w-0 text-sm leading-normal" for="nested-subprocess-demo-readonly" id="nestedsubprocess-control-2-label"
                            >Read only<p-toggleswitch inputId="nested-subprocess-demo-readonly" [ngModel]="readOnly()" (ngModelChange)="readOnly.set($event)"
                        /></label>
                    </diagram-demo-control-row>
                    <p class="lesson px-4 pt-0 pb-4 m-0 leading-normal wrap-anywhere">Children use local coordinates and scope sub. Collapse hides the inner process without deleting it. Moving a connected child alone outside its scope rejects.</p>
                    <p-diagram-viewport
                        style="background: var(--p-diagram-editor-canvas); color: var(--p-diagram-text)"
                        class="min-w-0 min-h-[560px]! text-sm leading-[1.4] max-[600px]:min-h-[420px]!"
                        [autoFit]="true"
                        [virtualization]="detailAtAllZooms"
                        label="Nested Subprocess canvas"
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
                Select Check order to collapse or expand it. The inner Start, Check stock and End stay saved as its children, their positions are local and their <i>scopeId</i> is <i>sub</i>. Outside scope belongs to the process page.
                <b>Try moving child out</b> is rejected because its connected inner flow would cross the scope; the revision and the history stay unchanged.
            </p>
        </app-docsectiontext>
        <app-docsectiontext>
            <p>
                <i>diagramBpmnDestination(model, pageId, parentId?)</i> resolves the semantic process and scope through the actual lanes and subprocesses. Use <i>editor.reparent(ids, parentId)</i> for semantic transfers: it composes the ordinary lane
                or container transfer with updated process and scope metadata and with the ownership of internal flows. Moving both endpoints may work when all remaining relationships permit it. Changing only the generic <i>parentId</i> is not enough
                for a semantic scope transfer.
            </p>
        </app-docsectiontext>
        <app-docsectiontext>
            <p>
                Ordinary and transaction subprocesses contain None Starts. Transaction scopes also permit Cancel End events and attached interrupting Cancel boundaries. Event subprocesses have their own Start rules, described on the Events page. A
                fixed subprocess container cannot clip its content, and <i>collapsed</i> agrees in the semantic and the container state. Converting an empty subprocess to a task or call removes its container in one transaction. Internal children must
                be moved or removed before the conversion. Compatible boundary attachments may stay, and incompatible host or flow changes are rejected.
            </p>
        </app-docsectiontext>
    `,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class BpmnActivitiesOwnANestedProcessDoc {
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
    collapse() {
        const d = readDiagramBpmn(this.store().getRecord('nodes', 'sub')!);

        if (d?.kind === 'subprocess') this.bpmn()!.updateNode('sub', { ...d, collapsed: !d.collapsed });
    }
    moveOut() {
        this.bpmn()!.run((e) => e.reparent(['work'], null));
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
