import { ChangeDetectionStrategy, Component, computed, DestroyRef, effect, inject, signal, viewChild } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ButtonDirective } from '@openng/optimus-ui/button';
import {
    captureDiagramSequenceFragment,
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
    const initial: DiagramModel = { schemaVersion: 1, id: 'SequenceFragmentsFragmentReuse-document', pages: [createDiagramSequencePage('p', 'Fragment reuse')], layers: [{ id: 'l', pageId: 'p', name: 'Model' }], nodes: [], connectors: [] };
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

        check(editor.createInteraction('interaction', 'Fragment reuse', { pageId: 'p', layerId: 'l', bounds: { x: 20, y: 20, width: 720, height: 850 } }));
        check(editor.createParticipant('customer', 'interaction', 'Customer', 'User', 'actor', 95));
        check(editor.createParticipant('orders', 'interaction', 'Orders', 'Service', 'object', 435));
        check(editor.createMessage('call', { ...own, sort: 'synchCall', name: 'submit', arguments: '' }, end('customer:lifeline', 140), end('orders:lifeline', 150)));
        check(editor.createFragment('retry', 'interaction', 'loop', ['customer:lifeline', 'orders:lifeline'], 190, [{ id: 'body', guard: 'retry', height: 190 }], 'Retry', { min: 0, max: 3 }));
        check(editor.createMessage('probe', { ...own, scopeId: 'body', sort: 'asynchCall', name: 'check', arguments: '' }, end('customer:lifeline', 290), end('orders:lifeline', 300)));
        check(editor.createFragment('outcome', 'interaction', 'opt', ['customer:lifeline', 'orders:lifeline'], 495, [{ id: 'outcome-body', guard: 'approved', height: 180 }], 'Outcome'));
        check(editor.createMessage('dependent-reply', { ...own, scopeId: 'outcome-body', sort: 'reply', name: 'accepted', arguments: '', replyTo: 'call' }, end('orders:lifeline', 610), end('customer:lifeline', 620)));

        return JSON.parse(JSON.stringify(made.value.getSnapshot())) as DiagramModel;
    } finally {
        session.dispose();
        made.value.dispose();
    }
}

@Component({
    selector: 'diagram-sequence-fragments-fragment-reuse-doc',
    standalone: true,
    imports: [DiagramDemoControlRow, DiagramModule, DiagramSequenceRoot, DiagramSequenceInspectorUI, DiagramCommandGroupUI, FormsModule, ButtonDirective, Select, ToggleSwitch, AppCode, AppDocSectionText],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>
                A combined fragment can be captured as a new, independent Interaction: it brings the participants and lifelines it covers and everything its operands own. Capture reads the source only and refuses a fragment that depends on something
                outside it.
            </p>
        </app-docsectiontext>
        <div class="card p-0! overflow-hidden">
            <p-diagram-root [navigationOptions]="{ fitMaxZoom: 1.15 }" [store]="store()" pageId="p" [symbols]="registry" [editingOptions]="editingOptions()">
                <p-diagram-sequence-root [showDefaultStatus]="false">
                    <diagram-demo-control-row class="controls p-4 flex flex-wrap gap-3 items-end min-w-0" role="group" aria-label="Fragment reuse editing">
                        <label class="grid flex-col gap-1 max-w-full min-w-0 text-sm leading-normal max-[600px]:[flex:1_1_11rem]" for="fragmentreuse-control-1"
                            ><span id="fragmentreuse-control-1-label">Entity</span
                            ><p-select
                                ariaLabelledBy="fragmentreuse-control-1-label"
                                inputId="fragmentreuse-control-1"
                                class="w-44 max-w-full max-[600px]:w-full"
                                ariaLabel="Fragment reuse element"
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
                            <button pButton type="button" (click)="select('retry')">Focus Retry</button>
                            <button pButton severity="secondary" type="button" [outlined]="true" (click)="capture()" [disabled]="semantic()?.busy()">Capture Retry</button>
                            <button pButton severity="secondary" type="button" [outlined]="true" (click)="paste()" [disabled]="readOnly() || semantic()?.busy() || !captured()">Paste captured Interaction</button>
                            <button pButton severity="secondary" type="button" [outlined]="true" (click)="invalid()" [disabled]="semantic()?.busy()">Try dependent fragment capture</button>
                        </div>
                    </diagram-demo-control-row>
                    <diagram-demo-control-row class="view-controls px-4 pt-0 pb-4 flex flex-wrap gap-3 items-end min-w-0 max-[600px]:w-full" role="group" aria-label="View and history">
                        <button pButton severity="secondary" type="button" [outlined]="true" (click)="fit()">Fit model</button>
                        <button pButton severity="secondary" type="button" [outlined]="true" (click)="fitSelected()" [disabled]="!selected()">Fit selected</button>
                        <button pButton severity="secondary" type="button" [outlined]="true" (click)="restart()">Restart example</button>
                        <p-diagram-command-group-ui label="History" [commandIds]="['undo', 'redo']" />
                        <label class="grid flex-col gap-1 max-w-full min-w-0 text-sm leading-normal" for="fragmentreuse-readonly" id="fragmentreuse-control-2-label">
                            Read only<p-toggleswitch inputId="fragmentreuse-readonly" [ngModel]="readOnly()" (ngModelChange)="readOnly.set($event)" />
                        </label>
                    </diagram-demo-control-row>
                    <p class="lesson px-4 pt-0 pb-4 m-0 leading-normal wrap-anywhere">
                        Capture Retry includes its covered participant/lifeline authorities as an independent Interaction. Paste creates fresh identities and has one Undo. Outcome cannot be captured alone because its reply depends on submit outside
                        the fragment; capture the whole Interaction or repair that reference first.
                    </p>
                    <p-diagram-viewport
                        style="height: 760px; background: var(--p-diagram-editor-canvas); color: var(--p-diagram-text)"
                        class="min-w-0 min-h-[560px]! text-sm leading-[1.4] max-[600px]:min-h-[420px]!"
                        [autoFit]="true"
                        [virtualization]="detailAtAllZooms"
                        label="Fragment reuse canvas"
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
                Choose <b>Capture Retry</b>, then <b>Paste captured Interaction</b>. The capture carries the covered participants and lifelines with the contents of Retry as an independent Interaction. Paste remaps every identity, and one Undo
                removes the complete pasted graph. The demo keeps the serialized text in memory and clears it on restart.
            </p>
            <p>
                <b>Try dependent fragment capture</b> is refused for Outcome, because its reply names the call <i>submit</i> outside the fragment. Capture the whole Interaction or repair that reference first. Capture never guesses a destination,
                never includes unrelated parent behavior and never silently drops a reply or execution dependency.
            </p>
        </app-docsectiontext>
        <app-code></app-code>
    `
})
export class SequenceFragmentsFragmentReuseDoc {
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
    readonly captured = signal('');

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
        this.captured.set('');
        previous.dispose();
    }

    capture() {
        try {
            this.captured.set(JSON.stringify(captureDiagramSequenceFragment(this.store().getSnapshot(), 'retry')));
            this.semantic()!.status.set('Retry captured with independent Interaction authority.');
        } catch (error) {
            this.semantic()!.status.set(error instanceof Error ? error.message : String(error));
        }
    }

    paste() {
        const text = this.captured();

        if (text) this.semantic()!.status.set(this.root()!.session().clipboard.pasteText(text, { pageId: 'p', layerId: 'l' }).status);
    }

    invalid() {
        try {
            captureDiagramSequenceFragment(this.store().getSnapshot(), 'outcome');
            this.semantic()!.status.set('Outcome captured.');
        } catch (error) {
            this.semantic()!.status.set(error instanceof Error ? error.message : String(error));
        }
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
