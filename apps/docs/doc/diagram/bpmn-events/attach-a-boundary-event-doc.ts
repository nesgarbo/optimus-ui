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
import { InputNumber } from '@openng/optimus-ui/inputnumber';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

function model(): DiagramModel {
    const scope = { processId: 'process', scopeId: 'process' };
    const doc: DiagramModel = {
        schemaVersion: 1,
        id: 'BoundaryEventDemo-document',
        pages: [{ id: 'process', name: 'Boundary Event', extensions: { primeuiNotation: bpmnEnvelope({ kind: 'process' }) } }],
        layers: [{ id: 'main', pageId: 'process', name: 'Process' }],
        nodes: [],
        connectors: []
    };
    const add = (id: string, name: string, data: DiagramBpmnNode, x: number, y: number, width = 140, height = 80, parentId?: string) =>
        doc.nodes.push(createDiagramBpmnNode(data, { id, pageId: 'process', layerId: 'main', bounds: { x, y, width, height }, ...(parentId ? { parentId } : {}) }, name, doc));
    const flow = (id: string, source: string, target: string, data: DiagramBpmnFlow = { ...scope, kind: 'sequence' }) => doc.connectors.push(createDiagramBpmnFlow(doc, id, source, target, data));

    add('work', 'Fulfill order', { ...scope, kind: 'task', task: 'service' }, 55, 50, 200, 110);
    add('deadline', 'Deadline', { ...scope, kind: 'boundary', trigger: 'timer', attachedToId: 'work', interrupting: false }, 0, 0, 36, 36);
    add('handler', 'Handle delay', { ...scope, kind: 'task', task: 'user' }, 360, 220, 150, 90);
    flow('timeout', 'deadline', 'handler');

    return doc;
}

@Component({
    selector: 'diagram-bpmn-events-attach-a-boundary-event-doc',
    imports: [AppCode, AppDocSectionText, DiagramDemoControlRow, DiagramModule, DiagramBpmnRoot, DiagramBpmnInspectorUI, DiagramCommandGroupUI, FormsModule, ButtonDirective, Select, ToggleSwitch, InputNumber],
    standalone: true,
    template: `
        <app-docsectiontext>
            <p>Attach a boundary event to an activity and move it around the edge of the host. Choose a Side and an Offset, then use <b>Place attachment</b>.</p>
        </app-docsectiontext>
        <div class="card p-0! overflow-hidden">
            <p-diagram-root [navigationOptions]="{ fitMaxZoom: 1.15 }" [store]="store()" pageId="process" [symbols]="registry" [editingOptions]="editingOptions()"
                ><p-diagram-bpmn-root [showDefaultStatus]="false">
                    <diagram-demo-control-row class="controls p-4 flex flex-wrap gap-3 items-end min-w-0" role="group" aria-label="Boundary Event editing">
                        <label class="grid flex-col gap-1 max-w-full min-w-0 text-sm leading-normal max-[600px]:[flex:1_1_11rem]" for="boundaryevent-control-1"
                            ><span id="boundaryevent-control-1-label">Entity</span
                            ><p-select
                                ariaLabelledBy="boundaryevent-control-1-label"
                                inputId="boundaryevent-control-1"
                                class="w-44 max-w-full max-[600px]:w-full"
                                ariaLabel="Boundary Event element"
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
                        <label class="grid flex-col gap-1 max-w-full min-w-0 text-sm leading-normal max-[600px]:[flex:1_1_11rem]" for="boundaryevent-control-2"
                            ><span id="boundaryevent-control-2-label">Side</span
                            ><p-select
                                ariaLabelledBy="boundaryevent-control-2-label"
                                inputId="boundaryevent-control-2"
                                class="w-44 max-w-full max-[600px]:w-full"
                                ariaLabel="Attachment side"
                                [options]="sides"
                                [ngModel]="side()"
                                (ngModelChange)="side.set($event)"
                                appendTo="body" /></label
                        ><label class="grid flex-col gap-1 max-w-full min-w-0 text-sm leading-normal max-[600px]:[flex:1_1_11rem]"
                            >Offset<p-inputnumber
                                style="width: 120px"
                                class=""
                                [inputStyle]="{ width: '100%' }"
                                inputId="boundary-offset"
                                ariaLabel="Attachment offset"
                                [min]="0"
                                [max]="1"
                                [step]="0.1"
                                [ngModel]="offset()"
                                (ngModelChange)="offset.set($event ?? 0.75)"
                        /></label>
                        <div class="actions flex flex-wrap gap-2 items-end min-w-0">
                            <button pButton type="button" (click)="place()" [disabled]="readOnly() || bpmn()?.busy()">Place attachment</button
                            ><button pButton type="button" (click)="rotate()" [disabled]="readOnly() || bpmn()?.busy()">Rotate host</button>
                        </div>
                    </diagram-demo-control-row>
                    <diagram-demo-control-row class="view-controls px-4 pt-0 pb-4 flex flex-wrap gap-3 items-end min-w-0 max-[600px]:w-full" role="group" aria-label="View and history">
                        <button pButton severity="secondary" type="button" [outlined]="true" (click)="fit()">Fit</button><button pButton severity="secondary" type="button" [outlined]="true" (click)="restart()">Restart example</button
                        ><p-diagram-command-group-ui label="History" [commandIds]="['undo', 'redo']" />
                        <label class="grid flex-col gap-1 max-w-full min-w-0 text-sm leading-normal" for="boundary-event-demo-readonly" id="boundaryevent-control-3-label"
                            >Read only<p-toggleswitch inputId="boundary-event-demo-readonly" [ngModel]="readOnly()" (ngModelChange)="readOnly.set($event)"
                        /></label>
                    </diagram-demo-control-row>
                    <p class="lesson px-4 pt-0 pb-4 m-0 leading-normal wrap-anywhere">
                        Deadline is attached to Fulfill order. Move, resize or rotate the host and the attachment follows. Choose a side and normalized offset; the non-interrupting Timer may originate sequence flow.
                    </p>
                    <p-diagram-viewport
                        style="background: var(--p-diagram-editor-canvas); color: var(--p-diagram-text)"
                        class="min-w-0 min-h-[560px]! text-sm leading-[1.4] max-[600px]:min-h-[420px]!"
                        [autoFit]="true"
                        [virtualization]="detailAtAllZooms"
                        label="Boundary Event canvas"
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
                Offset is normalized from 0 to 1 along the chosen side. <b>Rotate host</b> rotates Fulfill order together with its attached boundary; the boundary stays attached instead of becoming an independent child position. The Side and Offset
                controls reposition it through the attachment policy. An independent ordinary drag is rejected because the geometry belongs to the host, while moving, resizing or collapsing the host keeps the relationship. The Timer boundary here is
                non-interrupting and can originate a normal handler flow.
            </p>
        </app-docsectiontext>
        <app-docsectiontext>
            <p>
                <i>editor.attach(id, activityId, trigger, interrupting = true)</i> creates a boundary 32 world units wide, initially on the bottom side at offset 0.75. Compensation forces <i>interrupting: false</i>.
                <i>placeAttachment(id, side, offset)</i> changes the placement. The boundary data names its host in <i>attachedToId</i>, and the actual <i>parentId</i> and attachment must agree. Hosts are tasks, calls or non-event subprocesses. Error
                and Cancel always interrupt, and Cancel requires a transaction subprocess. None, Terminate and Link are excluded as boundaries.
            </p>
        </app-docsectiontext>
    `,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class BpmnEventsAttachABoundaryEventDoc {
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
        this.side.set('bottom');
        this.offset.set(0.75);
        previous.dispose();
    }
    readonly side = signal<'top' | 'right' | 'bottom' | 'left'>('bottom');
    readonly offset = signal(0.75);
    readonly sides = ['top', 'right', 'bottom', 'left'];
    place() {
        this.bpmn()!.run((e) => e.placeAttachment('deadline', this.side(), this.offset()));
    }
    rotate() {
        this.bpmn()!.run(() => this.root()!.session().edit({ kind: 'rotate', degrees: 30 }, ['work']));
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
