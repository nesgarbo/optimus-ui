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
        id: 'BranchingGatewayDemo-document',
        pages: [{ id: 'process', name: 'Branching Gateway', extensions: { primeuiNotation: bpmnEnvelope({ kind: 'process' }) } }],
        layers: [{ id: 'main', pageId: 'process', name: 'Process' }],
        nodes: [],
        connectors: []
    };
    const add = (id: string, name: string, data: DiagramBpmnNode, x: number, y: number, width = 140, height = 80, parentId?: string) =>
        doc.nodes.push(createDiagramBpmnNode(data, { id, pageId: 'process', layerId: 'main', bounds: { x, y, width, height }, ...(parentId ? { parentId } : {}) }, name, doc));
    const flow = (id: string, source: string, target: string, data: DiagramBpmnFlow = { ...scope, kind: 'sequence' }) => doc.connectors.push(createDiagramBpmnFlow(doc, id, source, target, data));

    add('work', 'Review', { ...scope, kind: 'task', task: 'user' }, 25, 115);
    add('choice', 'Approved?', { ...scope, kind: 'gateway', gateway: 'exclusive', defaultFlowId: 'no' }, 220, 135, 48, 48);
    add('yes-task', 'Ship', { ...scope, kind: 'task', task: 'service' }, 360, 35);
    add('no-task', 'Clarify', { ...scope, kind: 'task', task: 'user' }, 360, 230);
    flow('in', 'work', 'choice');
    flow('yes', 'choice', 'yes-task', { ...scope, kind: 'sequence', condition: 'approved' });
    flow('no', 'choice', 'no-task');

    return doc;
}

@Component({
    selector: 'diagram-bpmn-gateways-model-an-ordinary-decision-doc',
    imports: [AppCode, AppDocSectionText, DiagramDemoControlRow, DiagramModule, DiagramBpmnRoot, DiagramBpmnInspectorUI, DiagramCommandGroupUI, FormsModule, ButtonDirective, Select, ToggleSwitch],
    standalone: true,
    template: `
        <app-docsectiontext>
            <p>
                The initial graph isolates the gateway decision. Review has no incoming sequence flow, and Ship and Clarify have no outgoing flows, so it starts with completeness warnings. Add the surrounding process to complete it; these warnings do
                not reject the valid branch edits.
            </p>
        </app-docsectiontext>
        <div class="card p-0! overflow-hidden">
            <p-diagram-root [navigationOptions]="{ fitMaxZoom: 1.15 }" [store]="store()" pageId="process" [symbols]="registry" [editingOptions]="editingOptions()"
                ><p-diagram-bpmn-root [showDefaultStatus]="false">
                    <diagram-demo-control-row class="controls p-4 flex flex-wrap gap-3 items-end min-w-0" role="group" aria-label="Branching Gateway editing">
                        <label class="grid flex-col gap-1 max-w-full min-w-0 text-sm leading-normal max-[600px]:[flex:1_1_11rem]" for="branchinggateway-control-1"
                            ><span id="branchinggateway-control-1-label">Entity</span
                            ><p-select
                                ariaLabelledBy="branchinggateway-control-1-label"
                                inputId="branchinggateway-control-1"
                                class="w-44 max-w-full max-[600px]:w-full"
                                ariaLabel="Branching Gateway element"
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

                        <div class="actions flex flex-wrap gap-2 items-end min-w-0"></div>
                    </diagram-demo-control-row>
                    <diagram-demo-control-row class="view-controls px-4 pt-0 pb-4 flex flex-wrap gap-3 items-end min-w-0 max-[600px]:w-full" role="group" aria-label="View and history">
                        <button pButton severity="secondary" type="button" [outlined]="true" (click)="fit()">Fit</button><button pButton severity="secondary" type="button" [outlined]="true" (click)="restart()">Restart example</button
                        ><p-diagram-command-group-ui label="History" [commandIds]="['undo', 'redo']" />
                        <label class="grid flex-col gap-1 max-w-full min-w-0 text-sm leading-normal" for="branching-gateway-demo-readonly" id="branchinggateway-control-2-label"
                            >Read only<p-toggleswitch inputId="branching-gateway-demo-readonly" [ngModel]="readOnly()" (ngModelChange)="readOnly.set($event)"
                        /></label>
                    </diagram-demo-control-row>
                    <p class="lesson px-4 pt-0 pb-4 m-0 leading-normal wrap-anywhere">Approved is a conditional branch. Clarify is the default outgoing flow. Select the gateway or either branch to edit its metadata; conditions remain descriptive.</p>
                    <p-diagram-viewport
                        style="background: var(--p-diagram-editor-canvas); color: var(--p-diagram-text)"
                        class="min-w-0 min-h-[560px]! text-sm leading-[1.4] max-[600px]:min-h-[420px]!"
                        [autoFit]="true"
                        [virtualization]="detailAtAllZooms"
                        label="Branching Gateway canvas"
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
                The short slash across the start of <b>Clarify</b> marks the default outgoing flow. It sits outside the gateway, and the arrowhead at the other end indicates the direction. The <b>X</b> inside <b>Approved?</b> identifies the exclusive
                gateway.
            </p>
        </app-docsectiontext>
        <app-docsectiontext>
            <p>
                Select Approved? or a branch. Approved has a condition and Clarify is the default. The inspector changes the gateway type, the default ID of the outgoing flow and the condition of a branch. Try Parallel while these decision properties
                remain: the incompatible metadata is rejected. Clear the condition and the default before converting the graph.
            </p>
        </app-docsectiontext>
        <app-docsectiontext>
            <div class="doc-tablewrapper">
                <table class="doc-table">
                    <thead>
                        <tr>
                            <th>Ordinary gateway</th>
                            <th>Branch metadata</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr>
                            <td><i>exclusive</i></td>
                            <td>Optional conditions and one outgoing <i>defaultFlowId</i></td>
                        </tr>
                        <tr>
                            <td><i>inclusive</i></td>
                            <td>Optional conditions and one outgoing <i>defaultFlowId</i></td>
                        </tr>
                        <tr>
                            <td><i>parallel</i></td>
                            <td>No conditions or default; the marker describes parallel branching and joining</td>
                        </tr>
                        <tr>
                            <td><i>complex</i></td>
                            <td>Optional conditions and default, plus the descriptive <i>activationCondition</i></td>
                        </tr>
                    </tbody>
                </table>
            </div>
        </app-docsectiontext>
        <app-docsectiontext>
            <p>
                A default references an actual outgoing sequence and carries no condition. Removing or reconnecting a referenced default requires repairing the owner. Conditions are nonblank and at most 2048 characters. These choices do not evaluate
                expressions or choose a route.
            </p>
        </app-docsectiontext>
    `,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class BpmnGatewaysModelAnOrdinaryDecisionDoc {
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
