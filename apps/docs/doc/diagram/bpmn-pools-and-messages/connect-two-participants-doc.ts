import { ChangeDetectionStrategy, Component, DestroyRef, computed, effect, inject, signal, viewChild } from '@angular/core';
import { FormsModule } from '@angular/forms';
import {
    DiagramBpmnEditor,
    DiagramBpmnInspectorUI,
    DiagramBpmnRoot,
    DiagramCommandGroupUI,
    DiagramModule,
    DiagramRoot,
    bpmnEnvelope,
    createDiagramBpmnLibrary,
    createDiagramBpmnModule,
    createDiagramSession,
    createDiagramStore,
    createDiagramSymbolRegistry
} from '@openng/optimus-ui/diagram';
import type { DiagramModel } from '@openng/optimus-ui/types/diagram';
import { DiagramDemoControlRow } from '@/doc/diagram/shared/diagram-demo-control-row';
import { ButtonDirective } from '@openng/optimus-ui/button';
import { Select } from '@openng/optimus-ui/select';
import { ToggleSwitch } from '@openng/optimus-ui/toggleswitch';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

function model(): DiagramModel {
    const result = createDiagramStore(
        {
            schemaVersion: 1,
            id: 'pools-document',
            pages: [{ id: 'process', name: 'Order collaboration', extensions: { primeuiNotation: bpmnEnvelope({ kind: 'collaboration' }) } }],
            layers: [{ id: 'main', pageId: 'process', name: 'Participants' }],
            nodes: [],
            connectors: []
        },
        { notationModules: [createDiagramBpmnModule()] }
    );

    if (result.ok === false) throw Error(JSON.stringify(result.diagnostics));

    const store = result.value,
        session = createDiagramSession(store, 'process'),
        editor = new DiagramBpmnEditor(store, session);

    const check = (r: { status: string; diagnostics: readonly { message: string }[] }) => {
        if (r.status !== 'committed') throw Error(r.diagnostics.map((d) => d.message).join(' ') || r.status);
    };

    check(editor.createParticipant('sender', 'process', 'main', 20, 20));
    check(editor.createParticipant('receiver', 'process', 'main', 20, 280));
    for (const id of ['sender', 'receiver']) check(session.swimlanes.execute({ kind: 'lane-update', poolId: id, id: id + ':lane', changes: { name: id === 'sender' ? 'Sales' : 'Fulfillment', size: 180 } }));
    for (const id of ['sender', 'receiver'])
        check(
            editor.create(
                { kind: 'task', task: id === 'sender' ? 'send' : 'receive', processId: id, scopeId: id },
                { id: id + '-task', pageId: 'process', layerId: 'main', parentId: id + ':lane', bounds: { x: 150, y: 45, width: 180, height: 90 } },
                id === 'sender' ? 'Send order' : 'Receive order'
            )
        );
    check(editor.connect('message', 'sender-task', 'receiver-task', { kind: 'message', processId: 'process', scopeId: 'process', messageVisibleKind: 'initiating' }));
    const doc = JSON.parse(JSON.stringify(store.getSnapshot())) as DiagramModel;

    session.dispose();
    store.dispose();

    return doc;
}

@Component({
    selector: 'diagram-bpmn-pools-and-messages-connect-two-participants-doc',
    imports: [AppCode, AppDocSectionText, DiagramDemoControlRow, DiagramModule, DiagramBpmnRoot, DiagramBpmnInspectorUI, DiagramCommandGroupUI, FormsModule, ButtonDirective, Select, ToggleSwitch],
    standalone: true,
    template: `
        <app-docsectiontext>
            <p>
                This example focuses on a message between participants. The two tasks intentionally have no incoming or outgoing sequence flows inside their pools, which produces completeness warnings. The message flow does not replace those process
                flows, and the warnings do not indicate a broken collaboration demo.
            </p>
        </app-docsectiontext>
        <div class="card p-0! overflow-hidden">
            <p-diagram-root [navigationOptions]="{ fitMaxZoom: 1.15 }" [store]="store()" pageId="process" [symbols]="registry" [editingOptions]="editingOptions()"
                ><p-diagram-bpmn-root [showDefaultStatus]="false">
                    <diagram-demo-control-row class="controls p-4 flex flex-wrap gap-3 items-end min-w-0" role="group" aria-label="Pools Messages editing">
                        <label class="grid flex-col gap-1 max-w-full min-w-0 text-sm leading-normal max-[600px]:[flex:1_1_11rem]" for="poolsmessages-control-1"
                            ><span id="poolsmessages-control-1-label">Entity</span
                            ><p-select
                                ariaLabelledBy="poolsmessages-control-1-label"
                                inputId="poolsmessages-control-1"
                                class="w-44 max-w-full max-[600px]:w-full"
                                ariaLabel="Pools Messages element"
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
                            <button pButton type="button" (click)="cross()" [disabled]="readOnly() || bpmn()?.busy()">Try cross-pool sequence</button
                            ><button pButton type="button" (click)="lane()" [disabled]="readOnly() || bpmn()?.busy()">Grow Sales lane</button>
                        </div>
                    </diagram-demo-control-row>
                    <diagram-demo-control-row class="view-controls px-4 pt-0 pb-4 flex flex-wrap gap-3 items-end min-w-0 max-[600px]:w-full" role="group" aria-label="View and history">
                        <button pButton severity="secondary" type="button" [outlined]="true" (click)="fit()">Fit</button><button pButton severity="secondary" type="button" [outlined]="true" (click)="restart()">Restart example</button
                        ><p-diagram-command-group-ui label="History" [commandIds]="['undo', 'redo']" />
                        <label class="grid flex-col gap-1 max-w-full min-w-0 text-sm leading-normal" for="pools-messages-demo-readonly" id="poolsmessages-control-2-label"
                            >Read only<p-toggleswitch inputId="pools-messages-demo-readonly" [ngModel]="readOnly()" (ngModelChange)="readOnly.set($event)"
                        /></label>
                    </diagram-demo-control-row>
                    <p class="lesson px-4 pt-0 pb-4 m-0 leading-normal wrap-anywhere">
                        Sales and Fulfillment belong to separate participants. Select the message to change its envelope in the inspector. A sequence flow across participants rejects. Lane growth uses the shared swimlane editor.
                    </p>
                    <p-diagram-viewport
                        style="background: var(--p-diagram-editor-canvas); color: var(--p-diagram-text)"
                        class="min-w-0 min-h-[560px]! text-sm leading-[1.4] max-[600px]:min-h-[420px]!"
                        [autoFit]="true"
                        [virtualization]="detailAtAllZooms"
                        label="Pools Messages canvas"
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
                Sales sends to Fulfillment through an initiating Message Flow. Select the message and use the inspector to choose the plain, initiating or non-initiating display. <b>Try cross-pool sequence</b> is rejected, because a sequence flow
                belongs inside one process. <b>Grow Sales lane</b> changes its geometry through the ordinary swimlane action, and Undo restores it. The complete source creates both participants with the typed editor before adding the lane-local tasks
                and the message. The participants are generic swimlane pools: nodes of type <i>pool</i> whose lane record has the ID of the pool followed by <i>:lane</i>.
            </p>
        </app-docsectiontext>
    `,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class BpmnPoolsAndMessagesConnectTwoParticipantsDoc {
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
    cross() {
        this.bpmn()!.connect('cross-pool', 'sender-task', 'receiver-task', { kind: 'sequence', processId: 'sender', scopeId: 'sender' });
    }
    lane() {
        const pool = this.store().getRecord('nodes', 'sender')!;

        this.bpmn()!.run(() =>
            this.root()!
                .session()
                .swimlanes.execute({ kind: 'lane-update', poolId: 'sender', id: 'sender:lane', changes: { size: pool.pool!.lanes[0].size + 30 } })
        );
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
