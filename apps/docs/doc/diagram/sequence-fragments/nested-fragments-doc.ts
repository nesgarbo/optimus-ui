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
    const initial: DiagramModel = {
        schemaVersion: 1,
        id: 'SequenceFragmentsNestedFragments-document',
        pages: [createDiagramSequencePage('p', 'Nested fragment ownership')],
        layers: [{ id: 'l', pageId: 'p', name: 'Model' }],
        nodes: [],
        connectors: []
    };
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

        check(editor.createInteraction('interaction', 'Nested fragment ownership', { pageId: 'p', layerId: 'l', bounds: { x: 20, y: 20, width: 720, height: 980 } }));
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
                    { id: 'accepted', guard: 'approved', height: 390 },
                    { id: 'declined', guard: 'else', height: 170 }
                ],
                'Outcome'
            )
        );
        check(editor.createFragment('retry', 'accepted', 'loop', ['customer:lifeline', 'orders:lifeline'], 235, [{ id: 'body', guard: 'retry', height: 170 }], 'Retry', { min: 0, max: 3 }));
        check(editor.createMessage('probe', { ...own, scopeId: 'body', sort: 'asynchCall', name: 'check', arguments: '' }, end('customer:lifeline', 330), end('orders:lifeline', 340)));
        check(editor.createMessage('failure', { ...own, scopeId: 'declined', sort: 'asynchSignal', name: 'declined', arguments: '' }, end('orders:lifeline', 665), end('customer:lifeline', 675)));
        check(editor.createMessage('later', { ...own, sort: 'asynchSignal', name: 'audit', arguments: '' }, end('customer:lifeline', 835), end('orders:lifeline', 845)));

        return JSON.parse(JSON.stringify(made.value.getSnapshot())) as DiagramModel;
    } finally {
        session.dispose();
        made.value.dispose();
    }
}

@Component({
    selector: 'diagram-sequence-fragments-nested-fragments-doc',
    standalone: true,
    imports: [DiagramDemoControlRow, DiagramModule, DiagramSequenceRoot, DiagramSequenceInspectorUI, DiagramCommandGroupUI, FormsModule, ButtonDirective, Select, ToggleSwitch, AppCode, AppDocSectionText],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>Retry sits inside the approved operand of Outcome, and <i>check</i> belongs to the body of Retry. Ownership is the scope of each record; the rectangles you see are only its drawing.</p>
        </app-docsectiontext>
        <div class="card p-0! overflow-hidden">
            <p-diagram-root [navigationOptions]="{ fitMaxZoom: 1.15 }" [store]="store()" pageId="p" [symbols]="registry" [editingOptions]="editingOptions()">
                <p-diagram-sequence-root [showDefaultStatus]="false">
                    <diagram-demo-control-row class="controls p-4 flex flex-wrap gap-3 items-end min-w-0" role="group" aria-label="Nested fragment ownership editing">
                        <label class="grid flex-col gap-1 max-w-full min-w-0 text-sm leading-normal max-[600px]:[flex:1_1_11rem]" for="nestedfragments-control-1"
                            ><span id="nestedfragments-control-1-label">Entity</span
                            ><p-select
                                ariaLabelledBy="nestedfragments-control-1-label"
                                inputId="nestedfragments-control-1"
                                class="w-44 max-w-full max-[600px]:w-full"
                                ariaLabel="Nested fragment ownership element"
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
                            <button pButton type="button" (click)="select('retry')">Focus nested Retry</button>
                            <button pButton severity="secondary" type="button" [outlined]="true" (click)="transfer()" [disabled]="readOnly() || semantic()?.busy()">Transfer audit into approved</button>
                            <button pButton severity="secondary" type="button" [outlined]="true" (click)="invalid()" [disabled]="readOnly() || semantic()?.busy()">Try visual-only membership</button>
                        </div>
                    </diagram-demo-control-row>
                    <diagram-demo-control-row class="view-controls px-4 pt-0 pb-4 flex flex-wrap gap-3 items-end min-w-0 max-[600px]:w-full" role="group" aria-label="View and history">
                        <button pButton severity="secondary" type="button" [outlined]="true" (click)="fit()">Fit model</button>
                        <button pButton severity="secondary" type="button" [outlined]="true" (click)="fitSelected()" [disabled]="!selected()">Fit selected</button>
                        <button pButton severity="secondary" type="button" [outlined]="true" (click)="restart()">Restart example</button>
                        <p-diagram-command-group-ui label="History" [commandIds]="['undo', 'redo']" />
                        <label class="grid flex-col gap-1 max-w-full min-w-0 text-sm leading-normal" for="nestedfragments-readonly" id="nestedfragments-control-2-label">
                            Read only<p-toggleswitch inputId="nestedfragments-readonly" [ngModel]="readOnly()" (ngModelChange)="readOnly.set($event)" />
                        </label>
                    </diagram-demo-control-row>
                    <p class="lesson px-4 pt-0 pb-4 m-0 leading-normal wrap-anywhere">
                        Retry is inside approved, and check belongs to Retry’s body. Transfer the complete audit message into approved with a drawing offset; both occurrences follow. Moving an occurrence visually into a child without changing
                        membership rejects. Participants remain Interaction authorities.
                    </p>
                    <p-diagram-viewport
                        style="height: 840px; background: var(--p-diagram-editor-canvas); color: var(--p-diagram-text)"
                        class="min-w-0 min-h-[560px]! text-sm leading-[1.4] max-[600px]:min-h-[420px]!"
                        [autoFit]="true"
                        [virtualization]="detailAtAllZooms"
                        label="Nested fragment ownership canvas"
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
                Choose <b>Focus nested Retry</b> and <b>Fit selected</b> to inspect the inner frame. <b>Transfer audit into approved</b> moves the audit message and both of its occurrences into the approved operand with a drawing offset.
                <b>Try visual-only membership</b> is rejected: it draws an occurrence inside a child region without giving it actual operand membership. Undo restores the whole transfer.
            </p>
        </app-docsectiontext>
        <app-code></app-code>
    `
})
export class SequenceFragmentsNestedFragmentsDoc {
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

    transfer() {
        this.semantic()!.run((e) => e.transfer(['later'], 'accepted', -315));
    }

    invalid() {
        this.semantic()!.run((e) => e.updateOccurrence('later:send', 335));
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
