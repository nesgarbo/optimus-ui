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
        id: 'EventGatewayDemo-document',
        pages: [{ id: 'process', name: 'Event Gateway', extensions: { primeuiNotation: bpmnEnvelope({ kind: 'process' }) } }],
        layers: [{ id: 'main', pageId: 'process', name: 'Process' }],
        nodes: [],
        connectors: []
    };
    const add = (id: string, name: string, data: DiagramBpmnNode, x: number, y: number, width = 140, height = 80, parentId?: string) =>
        doc.nodes.push(createDiagramBpmnNode(data, { id, pageId: 'process', layerId: 'main', bounds: { x, y, width, height }, ...(parentId ? { parentId } : {}) }, name, doc));
    const flow = (id: string, source: string, target: string, data: DiagramBpmnFlow = { ...scope, kind: 'sequence' }) => doc.connectors.push(createDiagramBpmnFlow(doc, id, source, target, data));

    add('work', 'Wait for reply', { ...scope, kind: 'task', task: 'send' }, 25, 110);
    add('choice', 'First event', { ...scope, kind: 'gateway', gateway: 'eventBased' }, 220, 130, 52, 52);
    add('message', 'Reply received', { ...scope, kind: 'event', position: 'intermediateCatch', trigger: 'message' }, 380, 45, 44, 44);
    add('timer', 'Deadline', { ...scope, kind: 'event', position: 'intermediateCatch', trigger: 'timer' }, 380, 255, 44, 44);
    add('receive', 'Receive task', { ...scope, kind: 'task', task: 'receive' }, 510, 140);
    flow('in', 'work', 'choice');
    flow('message-branch', 'choice', 'message');
    flow('timer-branch', 'choice', 'timer');

    return doc;
}

@Component({
    selector: 'diagram-bpmn-gateways-wait-for-modeled-event-choices-doc',
    imports: [AppCode, AppDocSectionText, DiagramDemoControlRow, DiagramModule, DiagramBpmnRoot, DiagramBpmnInspectorUI, DiagramCommandGroupUI, FormsModule, ButtonDirective, Select, ToggleSwitch],
    standalone: true,
    template: `
        <app-docsectiontext>
            <p>An event-based gateway waits for one of several events. The first event gateway targets a Message catch and a Timer catch.</p>
        </app-docsectiontext>
        <div class="card p-0! overflow-hidden">
            <p-diagram-root [navigationOptions]="{ fitMaxZoom: 1.15 }" [store]="store()" pageId="process" [symbols]="registry" [editingOptions]="editingOptions()"
                ><p-diagram-bpmn-root [showDefaultStatus]="false">
                    <diagram-demo-control-row class="controls p-4 flex flex-wrap gap-3 items-end min-w-0" role="group" aria-label="Event Gateway editing">
                        <label class="grid flex-col gap-1 max-w-full min-w-0 text-sm leading-normal max-[600px]:[flex:1_1_11rem]" for="eventgateway-control-1"
                            ><span id="eventgateway-control-1-label">Entity</span
                            ><p-select
                                ariaLabelledBy="eventgateway-control-1-label"
                                inputId="eventgateway-control-1"
                                class="w-44 max-w-full max-[600px]:w-full"
                                ariaLabel="Event Gateway element"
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
                            <button pButton type="button" (click)="mixed()" [disabled]="readOnly() || bpmn()?.busy()">Try mixed Receive branch</button
                            ><button pButton type="button" (click)="second()" [disabled]="readOnly() || bpmn()?.busy()">Try second incoming</button>
                        </div>
                    </diagram-demo-control-row>
                    <diagram-demo-control-row class="view-controls px-4 pt-0 pb-4 flex flex-wrap gap-3 items-end min-w-0 max-[600px]:w-full" role="group" aria-label="View and history">
                        <button pButton severity="secondary" type="button" [outlined]="true" (click)="fit()">Fit</button><button pButton severity="secondary" type="button" [outlined]="true" (click)="restart()">Restart example</button
                        ><p-diagram-command-group-ui label="History" [commandIds]="['undo', 'redo']" />
                        <label class="grid flex-col gap-1 max-w-full min-w-0 text-sm leading-normal" for="event-gateway-demo-readonly" id="eventgateway-control-2-label"
                            >Read only<p-toggleswitch inputId="event-gateway-demo-readonly" [ngModel]="readOnly()" (ngModelChange)="readOnly.set($event)"
                        /></label>
                    </diagram-demo-control-row>
                    <p class="lesson px-4 pt-0 pb-4 m-0 leading-normal wrap-anywhere">
                        First event branches to a Message catch and Timer catch. A Receive task cannot join the same configuration as Message catches, and each catch has one incoming branch.
                    </p>
                    <p-diagram-viewport
                        style="background: var(--p-diagram-editor-canvas); color: var(--p-diagram-text)"
                        class="min-w-0 min-h-[560px]! text-sm leading-[1.4] max-[600px]:min-h-[420px]!"
                        [autoFit]="true"
                        [virtualization]="detailAtAllZooms"
                        label="Event Gateway canvas"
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
            <p><b>Try mixed Receive branch</b> is rejected because Receive tasks cannot be mixed with Message catches, Multiple constituents included. <b>Try second incoming</b> is rejected because it adds another source into a choice target.</p>
        </app-docsectiontext>
        <app-docsectiontext>
            <p>
                Event-based targets are Receive tasks or intermediate Message, Signal, Timer, Conditional or Multiple catches. Each target has exactly one incoming branch and no duplicate edge. Receive targets cannot have attached boundaries.
                Multiple constituents are restricted to Message, Signal, Timer and Conditional. Event-based outgoing sequences cannot have conditions or defaults.
            </p>
        </app-docsectiontext>
        <app-docsectiontext>
            <p>
                <i>instantiate: true</i> describes a process-level entry choice. It is excluded inside subprocesses and permits no incoming sequence. <i>eventGatewayType</i> defaults to <i>exclusive</i>, and <i>parallel</i> requires
                <i>instantiate: true</i> in this profile. Missing two distinct outgoing choices produces a warning while authoring, and incompatible relationships are rejected.
            </p>
        </app-docsectiontext>
    `,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class BpmnGatewaysWaitForModeledEventChoicesDoc {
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
    mixed() {
        this.bpmn()!.connect('mixed', 'choice', 'receive', { kind: 'sequence', processId: 'process', scopeId: 'process' });
    }
    second() {
        this.bpmn()!.connect('second', 'work', 'message', { kind: 'sequence', processId: 'process', scopeId: 'process' });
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
