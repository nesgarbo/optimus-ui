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
import type { DiagramModel, DiagramSequenceOperator } from '@openng/optimus-ui/types/diagram';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';
import { DiagramDemoControlRow } from '@/doc/diagram/shared/diagram-demo-control-row';
import { sequenceEntityGroups } from '@/doc/diagram/shared/sequence-demo';

function model(): DiagramModel {
    const initial: DiagramModel = { schemaVersion: 1, id: 'SequenceFragmentsLoopOperators-document', pages: [createDiagramSequencePage('p', 'Loop and operators')], layers: [{ id: 'l', pageId: 'p', name: 'Model' }], nodes: [], connectors: [] };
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

        check(editor.createInteraction('interaction', 'Loop and operators', { pageId: 'p', layerId: 'l', bounds: { x: 20, y: 20, width: 720, height: 650 } }));
        check(editor.createParticipant('customer', 'interaction', 'Customer', 'User', 'actor', 95));
        check(editor.createParticipant('orders', 'interaction', 'Orders', 'Service', 'object', 435));
        check(editor.createFragment('retry', 'interaction', 'loop', ['customer:lifeline', 'orders:lifeline'], 160, [{ id: 'body', guard: 'retry requested', height: 230 }], 'Retry', { min: 0, max: 3 }));
        check(editor.createMessage('probe', { ...own, scopeId: 'body', sort: 'asynchCall', name: 'check', arguments: '' }, end('customer:lifeline', 270), end('orders:lifeline', 280)));

        return JSON.parse(JSON.stringify(made.value.getSnapshot())) as DiagramModel;
    } finally {
        session.dispose();
        made.value.dispose();
    }
}

@Component({
    selector: 'diagram-sequence-fragments-loop-operators-doc',
    standalone: true,
    imports: [DiagramDemoControlRow, DiagramModule, DiagramSequenceRoot, DiagramSequenceInspectorUI, DiagramCommandGroupUI, FormsModule, ButtonDirective, Select, ToggleSwitch, AppCode, AppDocSectionText],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>A loop fragment has exactly one operand and descriptive minimum and maximum counts. Choose another operator to compare its frame; the other single-operand operators drop the loop bounds.</p>
        </app-docsectiontext>
        <div class="card p-0! overflow-hidden">
            <p-diagram-root [navigationOptions]="{ fitMaxZoom: 1.15 }" [store]="store()" pageId="p" [symbols]="registry" [editingOptions]="editingOptions()">
                <p-diagram-sequence-root [showDefaultStatus]="false">
                    <diagram-demo-control-row class="controls p-4 flex flex-wrap gap-3 items-end min-w-0" role="group" aria-label="Loop and operators editing">
                        <label class="grid flex-col gap-1 max-w-full min-w-0 text-sm leading-normal max-[600px]:[flex:1_1_11rem]" for="loopoperators-control-1"
                            ><span id="loopoperators-control-1-label">Entity</span
                            ><p-select
                                ariaLabelledBy="loopoperators-control-1-label"
                                inputId="loopoperators-control-1"
                                class="w-44 max-w-full max-[600px]:w-full"
                                ariaLabel="Loop and operators element"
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
                        <label class="grid flex-col gap-1 max-w-full min-w-0 text-sm leading-normal max-[600px]:[flex:1_1_11rem]" for="loopoperators-control-3"
                            ><span id="loopoperators-control-3-label">Operator</span
                            ><p-select
                                ariaLabelledBy="loopoperators-control-3-label"
                                inputId="loopoperators-control-3"
                                class="w-44 max-w-full max-[600px]:w-full"
                                ariaLabel="Combined fragment operator"
                                [options]="operators"
                                [ngModel]="operator()"
                                (ngModelChange)="operator.set($event)"
                                appendTo="body"
                        /></label>
                        <div class="actions flex flex-wrap gap-2 items-end min-w-0">
                            <button pButton type="button" (click)="select('retry')">Focus Retry</button>
                            <button pButton severity="secondary" type="button" [outlined]="true" (click)="apply()" [disabled]="readOnly() || semantic()?.busy()">Apply operator</button>
                            <button pButton severity="secondary" type="button" [outlined]="true" (click)="invalid()" [disabled]="readOnly() || semantic()?.busy()">Try invalid loop bounds</button>
                        </div>
                    </diagram-demo-control-row>
                    <diagram-demo-control-row class="view-controls px-4 pt-0 pb-4 flex flex-wrap gap-3 items-end min-w-0 max-[600px]:w-full" role="group" aria-label="View and history">
                        <button pButton severity="secondary" type="button" [outlined]="true" (click)="fit()">Fit model</button>
                        <button pButton severity="secondary" type="button" [outlined]="true" (click)="fitSelected()" [disabled]="!selected()">Fit selected</button>
                        <button pButton severity="secondary" type="button" [outlined]="true" (click)="restart()">Restart example</button>
                        <p-diagram-command-group-ui label="History" [commandIds]="['undo', 'redo']" />
                        <label class="grid flex-col gap-1 max-w-full min-w-0 text-sm leading-normal" for="loopoperators-readonly" id="loopoperators-control-2-label">
                            Read only<p-toggleswitch inputId="loopoperators-readonly" [ngModel]="readOnly()" (ngModelChange)="readOnly.set($event)" />
                        </label>
                    </diagram-demo-control-row>
                    <p class="lesson px-4 pt-0 pb-4 m-0 leading-normal wrap-anywhere">
                        Retry has one explicit operand and descriptive minimum/maximum counts. Choose a supported single-operand operator to compare its frame. Switching away from loop removes loop bounds; guards and operators never execute.
                    </p>
                    <p-diagram-viewport
                        style="height: 640px; background: var(--p-diagram-editor-canvas); color: var(--p-diagram-text)"
                        class="min-w-0 min-h-[560px]! text-sm leading-[1.4] max-[600px]:min-h-[420px]!"
                        [autoFit]="true"
                        [virtualization]="detailAtAllZooms"
                        label="Loop and operators canvas"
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
                Retry owns one operand that contains <i>check</i>. Select an operator and choose <b>Apply operator</b>. Loop keeps its minimum and maximum counts; every other operator removes them. <b>Try invalid loop bounds</b> is rejected because
                the minimum is greater than the maximum, and applying the unchanged profile can be a noop. A changed profile is one Undo step.
            </p>
        </app-docsectiontext>
        <app-code></app-code>
    `
})
export class SequenceFragmentsLoopOperatorsDoc {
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
    readonly operators: DiagramSequenceOperator[] = ['loop', 'opt', 'par', 'seq', 'strict', 'break', 'critical', 'neg', 'assert'];
    readonly operator = signal<DiagramSequenceOperator>('loop');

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
        this.operator.set('loop');
        previous.dispose();
    }

    apply() {
        const operator = this.operator();

        this.semantic()!.run((e) => e.updateFragment('retry', { operator, name: 'Retry', covered: ['customer:lifeline', 'orders:lifeline'], position: 160, ...(operator === 'loop' ? { loop: { min: 0, max: 3 } } : {}) }));
    }

    invalid() {
        this.semantic()!.run((e) => e.updateFragment('retry', { operator: 'loop', name: 'Retry', covered: ['customer:lifeline', 'orders:lifeline'], position: 160, loop: { min: 3, max: 1 } }));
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
