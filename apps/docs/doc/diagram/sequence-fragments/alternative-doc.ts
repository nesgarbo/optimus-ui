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
    createDiagramSymbolRegistry,
    readDiagramSequence
} from '@openng/optimus-ui/diagram';
import { Select } from '@openng/optimus-ui/select';
import { ToggleSwitch } from '@openng/optimus-ui/toggleswitch';
import type { DiagramModel } from '@openng/optimus-ui/types/diagram';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';
import { DiagramDemoControlRow } from '@/doc/diagram/shared/diagram-demo-control-row';
import { sequenceEntityGroups } from '@/doc/diagram/shared/sequence-demo';

function model(): DiagramModel {
    const initial: DiagramModel = { schemaVersion: 1, id: 'SequenceFragmentsAlternative-document', pages: [createDiagramSequencePage('p', 'Alternative operands')], layers: [{ id: 'l', pageId: 'p', name: 'Model' }], nodes: [], connectors: [] };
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

        check(editor.createInteraction('interaction', 'Alternative operands', { pageId: 'p', layerId: 'l', bounds: { x: 20, y: 20, width: 720, height: 780 } }));
        check(editor.createParticipant('customer', 'interaction', 'Customer', 'User', 'actor', 95));
        check(editor.createParticipant('orders', 'interaction', 'Orders', 'Service', 'object', 435));
        check(
            editor.createFragment(
                'choice',
                'interaction',
                'alt',
                ['customer:lifeline', 'orders:lifeline'],
                160,
                [
                    { id: 'accepted', guard: 'approved', height: 180 },
                    { id: 'declined', guard: 'else', height: 180 }
                ],
                'Outcome'
            )
        );
        check(editor.createMessage('success', { ...own, scopeId: 'accepted', sort: 'asynchSignal', name: 'accepted', arguments: '' }, end('orders:lifeline', 265), end('customer:lifeline', 275)));
        check(editor.createMessage('failure', { ...own, scopeId: 'declined', sort: 'asynchSignal', name: 'declined', arguments: '' }, end('orders:lifeline', 445), end('customer:lifeline', 455)));

        return JSON.parse(JSON.stringify(made.value.getSnapshot())) as DiagramModel;
    } finally {
        session.dispose();
        made.value.dispose();
    }
}

@Component({
    selector: 'diagram-sequence-fragments-alternative-doc',
    standalone: true,
    imports: [DiagramDemoControlRow, DiagramModule, DiagramSequenceRoot, DiagramSequenceInspectorUI, DiagramCommandGroupUI, FormsModule, ButtonDirective, Select, ToggleSwitch, AppCode, AppDocSectionText],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>An <i>alt</i> fragment holds ordered operands, each with its own guard. A message belongs to a branch through its <i>scopeId</i>, which is the operand ID, not through the place where it is drawn.</p>
        </app-docsectiontext>
        <div class="card p-0! overflow-hidden">
            <p-diagram-root [navigationOptions]="{ fitMaxZoom: 1.15 }" [store]="store()" pageId="p" [symbols]="registry" [editingOptions]="editingOptions()">
                <p-diagram-sequence-root [showDefaultStatus]="false">
                    <diagram-demo-control-row class="controls p-4 flex flex-wrap gap-3 items-end min-w-0" role="group" aria-label="Alternative operands editing">
                        <label class="grid flex-col gap-1 max-w-full min-w-0 text-sm leading-normal max-[600px]:[flex:1_1_11rem]" for="alternative-control-1"
                            ><span id="alternative-control-1-label">Entity</span
                            ><p-select
                                ariaLabelledBy="alternative-control-1-label"
                                inputId="alternative-control-1"
                                class="w-44 max-w-full max-[600px]:w-full"
                                ariaLabel="Alternative operands element"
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
                            <button pButton type="button" (click)="select('choice')">Focus Outcome</button>
                            <button pButton severity="secondary" type="button" [outlined]="true" (click)="reorder()" [disabled]="readOnly() || semantic()?.busy()">Reverse operands</button>
                            <button pButton severity="secondary" type="button" [outlined]="true" (click)="add()" [disabled]="readOnly() || semantic()?.busy() || hasReview()">Add review operand</button>
                            <button pButton severity="secondary" type="button" [outlined]="true" (click)="invalid()" [disabled]="readOnly() || semantic()?.busy()">Try second else</button>
                        </div>
                    </diagram-demo-control-row>
                    <diagram-demo-control-row class="view-controls px-4 pt-0 pb-4 flex flex-wrap gap-3 items-end min-w-0 max-[600px]:w-full" role="group" aria-label="View and history">
                        <button pButton severity="secondary" type="button" [outlined]="true" (click)="fit()">Fit all</button>
                        <button pButton severity="secondary" type="button" [outlined]="true" (click)="fitSelected()" [disabled]="!selected()">Fit selected</button>
                        <button pButton severity="secondary" type="button" [outlined]="true" (click)="restart()">Restart example</button>
                        <p-diagram-command-group-ui label="History" [commandIds]="['undo', 'redo']" />
                        <label class="grid flex-col gap-1 max-w-full min-w-0 text-sm leading-normal" for="alternative-readonly" id="alternative-control-2-label">
                            Read only<p-toggleswitch inputId="alternative-readonly" [ngModel]="readOnly()" (ngModelChange)="readOnly.set($event)" />
                        </label>
                    </diagram-demo-control-row>
                    <p class="lesson px-4 pt-0 pb-4 m-0 leading-normal wrap-anywhere">
                        Outcome owns approved and else operands with explicit message membership. Reverse operands to move each complete branch while retaining identities. A second else operand rejects. Add a separate review operand as unfinished
                        authoring.
                    </p>
                    <div class="px-4 pb-3 flex flex-wrap gap-2" role="group" aria-label="Canvas detail views">
                        <button pButton type="button" severity="secondary" [outlined]="true" (click)="view.frame('accepted')">Approved outcome</button>
                        <button pButton type="button" severity="secondary" [outlined]="true" (click)="view.frame('declined')">Other outcome</button>
                        <button pButton type="button" severity="secondary" [outlined]="true" (click)="view.frame('success')">Accepted message</button>
                        <button pButton type="button" severity="secondary" [outlined]="true" (click)="view.frame('failure')">Declined message</button>
                    </div>
                    <p-diagram-viewport
                        style="height: 720px; background: var(--p-diagram-editor-canvas); color: var(--p-diagram-text)"
                        class="min-w-0 min-h-[560px]! text-sm leading-[1.4] max-[600px]:min-h-[420px]!"
                        [initialFrame]="{ targetId: 'accepted' }"
                        #view="pDiagramViewport"
                        [virtualization]="detailAtAllZooms"
                        label="Alternative operands canvas"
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
                Outcome has an approved and an else operand, and each branch message names its operand. <b>Reverse operands</b> moves the complete branch contents with the order of the operands while their identities stay; Undo restores order and
                drawing positions together. <b>Add review operand</b> adds an unfinished branch that shows up as a completeness warning. <b>Try second else</b> is rejected: only one alt operand can use the exactly trimmed guard <i>else</i>.
            </p>
            <p>Select Outcome or an operand to edit the operator, covered lifelines, drawing position, guard and height in the form. Guards are descriptive text and are never evaluated.</p>
        </app-docsectiontext>
        <app-code></app-code>
    `
})
export class SequenceFragmentsAlternativeDoc {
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
    readonly hasReview = computed(() => this.snapshot().nodes.some((node) => node.id === 'review'));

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

    reorder() {
        const data = readDiagramSequence(this.store().getRecord('nodes', 'choice'));

        if (data?.kind === 'fragment') this.semantic()!.run((e) => e.reorderOperands('choice', [...data.operands].reverse()));
    }

    add() {
        this.semantic()!.run((e) => e.addOperand('choice', 'review', 'manual review', 120));
    }

    invalid() {
        this.semantic()!.run((e) => e.updateOperand('accepted', 'else'));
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
