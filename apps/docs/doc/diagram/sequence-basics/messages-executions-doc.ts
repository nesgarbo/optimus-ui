import { ChangeDetectionStrategy, Component, computed, DestroyRef, effect, inject, signal, viewChild } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ButtonDirective } from '@openng/optimus-ui/button';
import {
    createDiagramSequenceModule,
    createDiagramSequencePage,
    createDiagramSequenceSymbols,
    createDiagramSession,
    createDiagramStore,
    DiagramCommandGroupUI,
    DiagramModule,
    DiagramRoot,
    DiagramSequenceEditor,
    DiagramSequenceInspectorUI,
    DiagramSequenceRoot,
    createDiagramSymbolRegistry
} from '@openng/optimus-ui/diagram';
import { Select } from '@openng/optimus-ui/select';
import { ToggleSwitch } from '@openng/optimus-ui/toggleswitch';
import type { DiagramModel, DiagramSequenceMessageSort } from '@openng/optimus-ui/types/diagram';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';
import { DiagramDemoControlRow } from '@/doc/diagram/shared/diagram-demo-control-row';
import { sequenceEntityGroups } from '@/doc/diagram/shared/sequence-demo';

function model(): DiagramModel {
    const initial: DiagramModel = { schemaVersion: 1, id: 'SequenceBasicsMessagesExecutions-document', pages: [createDiagramSequencePage('p', 'Messages and executions')], layers: [{ id: 'l', pageId: 'p', name: 'Model' }], nodes: [], connectors: [] };
    const made = createDiagramStore(initial, { notationModules: [createDiagramSequenceModule()] });

    if (made.ok === false) throw Error(JSON.stringify(made.diagnostics));

    const session = createDiagramSession(made.value, 'p');
    const editor = new DiagramSequenceEditor(made.value, session);

    const check = (r: { status: string; diagnostics: readonly unknown[] }) => {
        if (r.status !== 'committed') throw Error(JSON.stringify(r));
    };

    try {
        const own = { interactionId: 'interaction', scopeId: 'interaction' };
        const end = (lifelineId: string, position: number) => ({ lifelineId, position });

        check(editor.createInteraction('interaction', 'Messages and executions', { pageId: 'p', layerId: 'l', bounds: { x: 20, y: 20, width: 720, height: 650 } }));
        check(editor.createParticipant('customer', 'interaction', 'Customer', 'User', 'actor', 95));
        check(editor.createParticipant('orders', 'interaction', 'Orders', 'Service', 'object', 435));
        check(editor.createMessage('call', { ...own, sort: 'synchCall', name: 'submit', arguments: 'order' }, end('customer:lifeline', 155), end('orders:lifeline', 165)));
        check(editor.createMessage('reply', { ...own, sort: 'reply', name: 'accepted', arguments: 'receipt', replyTo: 'call' }, end('orders:lifeline', 275), end('customer:lifeline', 285)));
        check(editor.createExecution('activation', 'orders:lifeline', 'call:receive', 'reply:send', 'Process', 0));

        return JSON.parse(JSON.stringify(made.value.getSnapshot())) as DiagramModel;
    } finally {
        session.dispose();
        made.value.dispose();
    }
}

@Component({
    selector: 'diagram-sequence-basics-messages-executions-doc',
    standalone: true,
    imports: [DiagramDemoControlRow, DiagramModule, DiagramSequenceRoot, DiagramSequenceInspectorUI, DiagramCommandGroupUI, FormsModule, ButtonDirective, Select, ToggleSwitch, AppCode, AppDocSectionText],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>
                An execution is the activation bar of a lifeline. Here it is bound to two existing occurrences: the receive end of <i>submit</i> and the send end of <i>accepted</i>. A standalone activation owns its own boundary occurrences instead.
            </p>
            <p>The Sequence profile checks the order of a reply against its call and does not allow ordinary rotation. Both attempts below are rejected as a whole and leave the model unchanged.</p>
        </app-docsectiontext>
        <div class="card p-0! overflow-hidden">
            <p-diagram-root [navigationOptions]="{ fitMaxZoom: 1.15 }" [store]="store()" pageId="p" [symbols]="registry" [editingOptions]="editingOptions()">
                <p-diagram-sequence-root [showDefaultStatus]="false">
                    <diagram-demo-control-row class="controls p-4 flex flex-wrap gap-3 items-end min-w-0" role="group" aria-label="Messages and executions editing">
                        <label class="grid flex-col gap-1 max-w-full min-w-0 text-sm leading-normal max-[600px]:[flex:1_1_11rem]" for="messagesexecutions-control-1"
                            ><span id="messagesexecutions-control-1-label">Entity</span
                            ><p-select
                                ariaLabelledBy="messagesexecutions-control-1-label"
                                inputId="messagesexecutions-control-1"
                                class="w-44 max-w-full max-[600px]:w-full"
                                ariaLabel="Messages and executions element"
                                [options]="entities()"
                                [group]="true"
                                optionGroupLabel="label"
                                optionGroupChildren="items"
                                optionLabel="label"
                                optionValue="id"
                                [showClear]="true"
                                [filter]="true"
                                [ngModel]="selected()"
                                (ngModelChange)="select($event)"
                                placeholder="Choose an element"
                                appendTo="body"
                        /></label>
                        <label class="grid flex-col gap-1 max-w-full min-w-0 text-sm leading-normal max-[600px]:[flex:1_1_11rem]" for="messagesexecutions-control-3"
                            ><span id="messagesexecutions-control-3-label">Message sort</span
                            ><p-select
                                ariaLabelledBy="messagesexecutions-control-3-label"
                                inputId="messagesexecutions-control-3"
                                class="w-44 max-w-full max-[600px]:w-full"
                                ariaLabel="Asynchronous message sort"
                                [options]="sorts"
                                [ngModel]="sort()"
                                (ngModelChange)="sort.set($event)"
                                appendTo="body"
                        /></label>
                        <div class="actions flex flex-wrap gap-2 items-end min-w-0">
                            <button pButton type="button" (click)="select('activation')">Focus activation</button>
                            <button pButton severity="secondary" type="button" [outlined]="true" (click)="asynchronous()" [disabled]="readOnly() || semantic()?.busy() || hasAsync()">Add asynchronous message</button>
                            <button pButton severity="secondary" type="button" [outlined]="true" (click)="standalone()" [disabled]="readOnly() || semantic()?.busy() || hasStandalone()">Add standalone activation</button>
                            <button pButton severity="secondary" type="button" [outlined]="true" (click)="invalid()" [disabled]="readOnly() || semantic()?.busy()">Try reply before call</button>
                            <button pButton severity="secondary" type="button" [outlined]="true" (click)="rotate()" [disabled]="readOnly() || semantic()?.busy()">Try rotation</button>
                        </div>
                    </diagram-demo-control-row>
                    <diagram-demo-control-row class="view-controls px-4 pt-0 pb-4 flex flex-wrap gap-3 items-end min-w-0 max-[600px]:w-full" role="group" aria-label="View and history">
                        <button pButton severity="secondary" type="button" [outlined]="true" (click)="fit()">Fit model</button>
                        <button pButton severity="secondary" type="button" [outlined]="true" (click)="fitSelected()" [disabled]="!selected()">Fit selected</button>
                        <button pButton severity="secondary" type="button" [outlined]="true" (click)="restart()">Restart example</button>
                        <p-diagram-command-group-ui label="History" [commandIds]="['undo', 'redo']" />
                        <label class="grid flex-col gap-1 max-w-full min-w-0 text-sm leading-normal" for="messagesexecutions-readonly" id="messagesexecutions-control-2-label">
                            Read only<p-toggleswitch inputId="messagesexecutions-readonly" [ngModel]="readOnly()" (ngModelChange)="readOnly.set($event)" />
                        </label>
                    </diagram-demo-control-row>
                    <p class="lesson px-4 pt-0 pb-4 m-0 leading-normal wrap-anywhere">
                        An activation binds to the call receive and reply send occurrences. Add an asynchronous call or signal, then Undo. Each Add action offers one specimen; Undo or Restart makes it available again. Standalone activation owns
                        explicit boundary occurrences. Try reply before call attempts a separate reply before submit; it rejects without changing accepted or the Process activation. The Sequence profile rejects ordinary rotation.
                    </p>
                    <p-diagram-viewport
                        style="height: 600px; background: var(--p-diagram-editor-canvas); color: var(--p-diagram-text)"
                        class="min-w-0 min-h-[560px]! text-sm leading-[1.4] max-[600px]:min-h-[420px]!"
                        [autoFit]="true"
                        [virtualization]="detailAtAllZooms"
                        label="Messages and executions canvas"
                    />
                    <div class="feedback px-4 py-3 m-0 wrap-anywhere max-h-24 overflow-auto text-sm leading-normal" role="status">
                        {{ semantic()?.status() }} · revision {{ revision() }} · Undo entries {{ store().historySize }} · {{ semantic()?.warnings()?.length ?? 0 }} completeness warnings
                    </div>
                    <section class="demo-inspector p-4 min-w-0" aria-label="Edit selected element">
                        <h3 class="demo-section-title mx-0 mt-0 mb-2 text-sm font-semibold leading-normal">Edit selected element</h3>
                        <p-diagram-sequence-inspector-ui [entityId]="selected()" />
                    </section>
                </p-diagram-sequence-root>
            </p-diagram-root>
        </div>
        <app-docsectiontext>
            <p>
                Choose <b>Focus activation</b> to see the Process bar between the call and its reply. <b>Add asynchronous message</b> adds a call or signal, <b>Add standalone activation</b> adds an activation with explicit boundaries, and Undo
                removes either. <b>Try reply before call</b> and <b>Try rotation</b> show what the profile refuses.
            </p>
        </app-docsectiontext>
        <app-code></app-code>
    `
})
export class SequenceBasicsMessagesExecutionsDoc {
    readonly detailAtAllZooms = { overviewZoom: 0 };
    readonly registry = createDiagramSymbolRegistry();
    readonly store = signal(this.create());
    readonly snapshot = signal(this.store().getSnapshot());
    readonly revision = signal(0);
    readonly root = viewChild(DiagramRoot);
    readonly semantic = viewChild(DiagramSequenceRoot);
    readonly readOnly = signal(false);
    readonly editingOptions = computed(() => ({ readOnly: this.readOnly() }));
    readonly selected = computed(() => this.root()?.interaction().selectedIds[0] ?? null);
    readonly entities = computed(() => sequenceEntityGroups(this.snapshot()));
    readonly sorts: DiagramSequenceMessageSort[] = ['asynchCall', 'asynchSignal'];
    readonly sort = signal<DiagramSequenceMessageSort>('asynchCall');
    readonly hasAsync = computed(() => this.snapshot().connectors.some((edge) => edge.id === 'async'));
    readonly hasStandalone = computed(() => this.snapshot().nodes.some((node) => node.id === 'standalone'));

    private create() {
        const made = createDiagramStore(model(), { notationModules: [createDiagramSequenceModule()] });

        if (made.ok === false) throw Error(JSON.stringify(made.diagnostics));

        return made.value;
    }

    select(id: string | null) {
        this.root()
            ?.session()
            .select(id ? [id] : []);
    }

    fit() {
        this.root()?.session().fit();
    }

    fitSelected() {
        const id = this.selected();

        if (id) this.root()?.session().fit([id]);
    }

    restart() {
        const previous = this.store();

        this.store.set(this.create());
        this.readOnly.set(false);
        this.sort.set('asynchCall');
        previous.dispose();
    }

    asynchronous() {
        this.semantic()!.run((e) =>
            e.createMessage(
                'async',
                { interactionId: 'interaction', scopeId: 'interaction', sort: this.sort(), name: 'notify', arguments: 'order' },
                { lifelineId: 'customer:lifeline', position: 330 },
                { lifelineId: 'orders:lifeline', position: 340 }
            )
        );
    }

    standalone() {
        this.semantic()!.run((e) => e.createStandaloneExecution('standalone', 'orders:lifeline', 420, 480, 'Audit', 1));
    }

    invalid() {
        this.semantic()!.run((e) =>
            e.createMessage(
                'early-reply',
                { interactionId: 'interaction', scopeId: 'interaction', sort: 'reply', name: 'premature reply', arguments: 'receipt', replyTo: 'call' },
                { lifelineId: 'orders:lifeline', position: 145 },
                { lifelineId: 'customer:lifeline', position: 150 }
            )
        );
    }

    rotate() {
        this.root()!.session().select(['orders']);
        this.semantic()!.status.set(this.root()!.session().edit({ kind: 'rotate', degrees: 15 }).status);
    }

    constructor() {
        for (const symbol of createDiagramSequenceSymbols()) this.registry.register(symbol);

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
            this.store().dispose();
            this.registry.dispose();
        });
    }
}
