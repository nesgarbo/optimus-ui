import { ChangeDetectionStrategy, Component, DestroyRef, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ButtonDirective } from '@openng/optimus-ui/button';
import { InputText } from '@openng/optimus-ui/inputtext';
import { Textarea } from '@openng/optimus-ui/textarea';
import { DiagramCommandButton, DiagramField, DiagramModule, DiagramNodeContentUI, createDiagramStore } from '@openng/optimus-ui/diagram';
import type { DiagramModel } from '@openng/optimus-ui/types/diagram';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

function createStore() {
    const model: DiagramModel = {
        schemaVersion: 1,
        id: 'model-backed-form',
        pages: [{ id: 'page', name: 'Example' }],
        layers: [{ id: 'layer', pageId: 'page', name: 'Content' }],
        nodes: [{ id: 'request', type: 'form', pageId: 'page', layerId: 'layer', bounds: { x: 0, y: 0, width: 340, height: 320 }, rotation: 0, ports: [], labels: [], data: { title: 'Ada Lovelace', notes: 'Check the delivery address.' } }],
        connectors: []
    };
    const result = createDiagramStore(model);

    if (result.ok === false) throw new Error('Invalid example model.');

    return result.value;
}

@Component({
    selector: 'diagram-content-edit-saved-fields-doc',
    imports: [AppCode, AppDocSectionText, DiagramModule, DiagramCommandButton, ButtonDirective, DiagramNodeContentUI, DiagramField, FormsModule, InputText, Textarea],
    standalone: true,
    template: `
        <app-docsectiontext>
            <p>
                Use <i>pDiagramField</i> on a native <i>input</i> or <i>textarea</i> to edit a key in the current node's <i>data</i>. The directive owns its value and editing session; do not also bind <i>ngModel</i> or <i>value</i> to that same
                field.
            </p>
        </app-docsectiontext>
        <div class="card p-0! overflow-hidden">
            @for (current of [store()]; track current) {
                <p-diagram-root [navigationOptions]="{ fitMaxZoom: 1.15 }" [store]="current" pageId="page" [editingOptions]="{ readOnly: readOnly() }" (commit)="revision.set($event.revision)">
                    <div class="controls p-4 flex flex-wrap items-end gap-3 min-w-0" role="group" aria-label="Model backed form controls">
                        <div class="editing-controls flex flex-wrap items-end gap-2 min-w-0 max-[600px]:w-full">
                            <button pButton class="demo-action" type="button" [attr.aria-pressed]="readOnly()" [outlined]="!readOnly()" (click)="readOnly.set(!readOnly())">{{ readOnly() ? 'Allow editing' : 'Make read-only' }}</button>
                        </div>
                        <div class="secondary-controls flex flex-wrap items-end gap-2 min-w-0 max-[600px]:w-full" role="group" aria-label="History, view and reset">
                            <button pButton severity="secondary" class="demo-action" type="button" [outlined]="true" pDiagramCommand="undo">Undo</button
                            ><button pButton severity="secondary" class="demo-action" type="button" [outlined]="true" pDiagramCommand="fit">Fit all</button
                            ><button pButton severity="secondary" class="demo-action" type="button" [outlined]="true" (click)="reset()">Reset</button>
                        </div>
                    </div>
                    <p class="guidance px-4 pt-0 pb-4 m-0 wrap-anywhere">Name and Notes edit saved data: Enter in Name or blur commits; Escape cancels. Local note is a component draft. Undo affects saved data only.</p>
                    <p-diagram-node-content-ui *pDiagramNodeDef="'form'; let node = node" align="start"
                        ><strong class="text-sm font-semibold leading-[1.35] wrap-anywhere" diagramNodeHeader>Customer request</strong>
                        <div style="gap: 0.4rem" diagramNodeBody class="form-fields grid text-sm leading-[1.4]">
                            <label style="gap: 0.2rem" class="grid">Name<input class="w-full min-w-0" pInputText pDiagramField="title" aria-label="Saved customer name" /></label
                            ><label style="gap: 0.2rem" class="grid">Notes<textarea class="w-full min-w-0" pTextarea pDiagramField="notes" rows="2" aria-label="Saved customer notes"></textarea></label
                            ><label style="gap: 0.2rem" class="grid">Local note<input class="w-full min-w-0" pInputText aria-label="Unsaved local note" [ngModel]="localNote()" (ngModelChange)="localNote.set($event)" /></label></div
                    ></p-diagram-node-content-ui>
                    <div class="px-4 pb-3 flex flex-wrap gap-2" role="group" aria-label="Canvas detail views"><button pButton type="button" severity="secondary" [outlined]="true" (click)="view.frame('request')">Focus form</button></div>
                    <p-diagram-viewport [initialFrame]="{ targetId: 'request' }" #view="pDiagramViewport" class="min-h-[560px]! text-sm leading-[1.4] max-[600px]:min-h-[420px]!" label="Model backed form canvas" />
                    <p class="feedback px-4 py-3 m-0 wrap-anywhere max-h-24 overflow-auto text-sm leading-normal" role="status" aria-live="polite">{{ savedText() }} · {{ feedback() }}</p>
                </p-diagram-root>
            }
        </div>
        <app-code></app-code>
        <app-docsectiontext>
            <p>
                Change <strong>Name</strong>, then press Enter or leave the field. The saved-data feedback updates after the commit. Choose <strong>Undo</strong> to restore its previous value. Type another name and press Escape to discard that draft.
                Change <strong>Local note</strong> and compare: it is component state and is unaffected by model Undo.
            </p>
        </app-docsectiontext>
        <app-code [code]="code1" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p>
                Focus starts a content draft, input updates it, and blur finishes it as one saved edit. Enter also finishes a native input; Enter in a textarea inserts a newline. Escape cancels and restores the saved value. IME composition retains
                the input's Enter/Escape keys while composition is active. Keystrokes in these fields do not trigger canvas shortcuts.
            </p>
            <p>
                Both directive bindings <i>[readOnly]</i> and <i>[readonly]</i> are supported. Either can make the field read-only, and the editor's policy can also block editing. The example's <strong>Make read-only</strong> changes
                <i>editingOptions.readOnly</i>, so the saved fields become read-only while the application-owned Local note remains editable. Record, ancestor and layer permissions still apply through the content gateway. The host remains responsible
                for controlled proposals; see Events and commands.
            </p>
            <p>
                For a button or other application control, use <i>actions.setData(changes)</i> from the node context. It submits a content command and reports its state/diagnostics; mutating component state alone does not save node data. Draft
                cancellation, policy changes and external commits can affect an active content edit. A selected node changing is not a mechanism for saving an unrelated local draft.
            </p>
        </app-docsectiontext>
    `,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class ContentEditSavedFieldsDoc {
    code1 = {
        html: `<label>
    Name
    <input pInputText pDiagramField="title" aria-label="Saved customer name" />
</label>
<label>
    Notes
    <textarea pTextarea pDiagramField="notes" aria-label="Saved customer notes"></textarea>
</label>`
    };

    readonly store = signal(createStore());
    readonly revision = signal(0);
    readonly feedback = signal('Ready.');
    readonly localNote = signal('Not saved in the model');
    readonly readOnly = signal(false);
    savedText(): string {
        this.revision();
        const data = this.store().getSnapshot().nodes[0].data;

        return `Saved name: ${data?.['title']}; notes: ${data?.['notes']}`;
    }
    constructor() {
        inject(DestroyRef).onDestroy(() => this.store().dispose());
    }
    reset(): void {
        const previous = this.store();

        this.store.set(createStore());
        previous.dispose();
        this.revision.set(0);
        this.localNote.set('Not saved in the model');
        this.readOnly.set(false);
        this.feedback.set('Original model, history and view restored.');
    }
}
