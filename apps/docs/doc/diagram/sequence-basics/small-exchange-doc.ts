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
import type { DiagramModel } from '@openng/optimus-ui/types/diagram';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';
import { DiagramDemoControlRow } from '@/doc/diagram/shared/diagram-demo-control-row';
import { sequenceEntityGroups } from '@/doc/diagram/shared/sequence-demo';

function model(): DiagramModel {
    const initial: DiagramModel = { schemaVersion: 1, id: 'SequenceBasicsSmallExchange-document', pages: [createDiagramSequencePage('p', 'Small exchange')], layers: [{ id: 'l', pageId: 'p', name: 'Model' }], nodes: [], connectors: [] };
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

        check(editor.createInteraction('interaction', 'Small exchange', { pageId: 'p', layerId: 'l', bounds: { x: 20, y: 20, width: 720, height: 650 } }));
        check(editor.createParticipant('customer', 'interaction', 'Customer', 'User', 'actor', 95));
        check(editor.createParticipant('orders', 'interaction', 'Orders', 'Service', 'object', 435));
        check(editor.createMessage('call', { ...own, sort: 'synchCall', name: 'submit', arguments: 'order' }, end('customer:lifeline', 155), end('orders:lifeline', 165)));
        check(editor.createMessage('reply', { ...own, sort: 'reply', name: 'accepted', arguments: 'receipt', replyTo: 'call' }, end('orders:lifeline', 275), end('customer:lifeline', 285)));

        return JSON.parse(JSON.stringify(made.value.getSnapshot())) as DiagramModel;
    } finally {
        session.dispose();
        made.value.dispose();
    }
}

@Component({
    selector: 'diagram-sequence-basics-small-exchange-doc',
    standalone: true,
    imports: [DiagramDemoControlRow, DiagramModule, DiagramSequenceRoot, DiagramSequenceInspectorUI, DiagramCommandGroupUI, FormsModule, ButtonDirective, Select, ToggleSwitch, AppCode, AppDocSectionText],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>
                Customer calls Orders and Orders replies. The <i>sd</i> frame is the Interaction that owns the exchange; its participants, lifelines, messages and the occurrences at their ends are separate records with stable identities. Select a
                participant or a message and edit it in the form below the canvas.
            </p>
            <p>
                The fixture builds the model with the public <i>DiagramSequenceEditor</i> inside a throw-away store and session, then hands the finished snapshot to the store the demo owns. <i>accepted</i> names the call it answers in <i>replyTo</i>;
                positions are drawing coordinates, not elapsed time, and each lifeline keeps its own order of occurrences.
            </p>
        </app-docsectiontext>
        <div class="card p-0! overflow-hidden">
            <p-diagram-root [navigationOptions]="{ fitMaxZoom: 1.15 }" [store]="store()" pageId="p" [symbols]="registry" [editingOptions]="editingOptions()">
                <p-diagram-sequence-root [showDefaultStatus]="false">
                    <diagram-demo-control-row class="controls p-4 flex flex-wrap gap-3 items-end min-w-0" role="group" aria-label="Small exchange editing">
                        <label class="grid flex-col gap-1 max-w-full min-w-0 text-sm leading-normal max-[600px]:[flex:1_1_11rem]" for="smallexchange-control-1"
                            ><span id="smallexchange-control-1-label">Entity</span
                            ><p-select
                                ariaLabelledBy="smallexchange-control-1-label"
                                inputId="smallexchange-control-1"
                                class="w-44 max-w-full max-[600px]:w-full"
                                ariaLabel="Small exchange element"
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
                        <div class="actions flex flex-wrap gap-2 items-end min-w-0">
                            <button pButton type="button" (click)="select('call')">Focus submit</button>
                        </div>
                    </diagram-demo-control-row>
                    <diagram-demo-control-row class="view-controls px-4 pt-0 pb-4 flex flex-wrap gap-3 items-end min-w-0 max-[600px]:w-full" role="group" aria-label="View and history">
                        <button pButton severity="secondary" type="button" [outlined]="true" (click)="fit()">Fit all</button>
                        <button pButton severity="secondary" type="button" [outlined]="true" (click)="fitSelected()" [disabled]="!selected()">Fit selected</button>
                        <button pButton severity="secondary" type="button" [outlined]="true" (click)="restart()">Restart example</button>
                        <p-diagram-command-group-ui label="History" [commandIds]="['undo', 'redo']" />
                        <label class="grid flex-col gap-1 max-w-full min-w-0 text-sm leading-normal" for="smallexchange-readonly" id="smallexchange-control-2-label">
                            Read only<p-toggleswitch inputId="smallexchange-readonly" [ngModel]="readOnly()" (ngModelChange)="readOnly.set($event)" />
                        </label>
                    </diagram-demo-control-row>
                    <p class="lesson px-4 pt-0 pb-4 m-0 leading-normal wrap-anywhere">
                        Customer calls Orders; accepted explicitly replies to submit. Select a participant or message and use Edit selected element. Positions are drawing coordinates; occurrences keep local lifeline order, not a total Interaction
                        clock.
                    </p>
                    <div class="px-4 pb-3 flex flex-wrap gap-2" role="group" aria-label="Canvas detail views">
                        <button pButton type="button" severity="secondary" [outlined]="true" (click)="view.frame('call')">Submit message</button>
                        <button pButton type="button" severity="secondary" [outlined]="true" (click)="view.frame('reply')">Reply message</button>
                        <button pButton type="button" severity="secondary" [outlined]="true" (click)="view.frame('customer')">Customer</button>
                        <button pButton type="button" severity="secondary" [outlined]="true" (click)="view.frame('orders')">Orders</button>
                    </div>
                    <p-diagram-viewport
                        style="height: 600px; background: var(--p-diagram-editor-canvas); color: var(--p-diagram-text)"
                        class="min-w-0 min-h-[560px]! text-sm leading-[1.4] max-[600px]:min-h-[420px]!"
                        [initialFrame]="{ targetId: 'call' }"
                        #view="pDiagramViewport"
                        [virtualization]="detailAtAllZooms"
                        label="Small exchange canvas"
                    />
                    <div class="feedback px-4 py-3 m-0 wrap-anywhere max-h-24 overflow-auto text-sm leading-normal" role="status">
                        {{ semantic()?.status() }} · revision {{ revision() }} · {{ semantic()?.warnings()?.length ?? 0 }} completeness warnings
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
                Choose <b>Focus submit</b>, then edit it in the form. Customer is an Actor participant and Orders an Object participant; submit is a synchronous call. Undo restores a complete edit, <b>Read only</b> keeps selection, Fit and inspection
                available while writes are refused, and <b>Restart example</b> returns to the original snapshot with an empty history.
            </p>
            <p>
                Install the module with <i>notationModules</i> when you create the store, register every symbol from <i>createDiagramSequenceSymbols()</i> in the <i>symbols</i> registry of the generic root, and nest
                <i>p-diagram-sequence-root</i> inside <i>p-diagram-root</i>. Mounting the form does not install the module.
            </p>
        </app-docsectiontext>
        <app-code></app-code>
    `
})
export class SequenceBasicsSmallExchangeDoc {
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
        previous.dispose();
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
