import { ChangeDetectionStrategy, Component, DestroyRef, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ButtonDirective } from '@openng/optimus-ui/button';
import { InputText } from '@openng/optimus-ui/inputtext';
import { Select } from '@openng/optimus-ui/select';
import { DiagramCommandButton, DiagramModule, type DiagramRoot, createDiagramStore } from '@openng/optimus-ui/diagram';
import type { DiagramModel } from '@openng/optimus-ui/types/diagram';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

function createStore() {
    const model: DiagramModel = {
        schemaVersion: 1,
        id: 'label-editing',
        pages: [{ id: 'page', name: 'Example' }],
        layers: [{ id: 'layer', pageId: 'page', name: 'Content' }],
        nodes: [
            {
                id: 'owner',
                type: 'task',
                pageId: 'page',
                layerId: 'layer',
                bounds: { x: 0, y: 0, width: 230, height: 130 },
                rotation: 0,
                ports: [],
                labels: [{ id: 'edit-title', text: 'Review request', position: { x: 0, y: 0 }, layout: 'centered-inside' }],
                data: { title: 'Review request' }
            }
        ],
        connectors: []
    };
    const result = createDiagramStore(model);

    if (result.ok === false) throw new Error('Invalid example model.');

    return result.value;
}

@Component({
    selector: 'diagram-labels-add-update-or-remove-doc',
    imports: [AppCode, AppDocSectionText, DiagramModule, DiagramCommandButton, ButtonDirective, FormsModule, InputText, Select],
    standalone: true,
    template: `
        <app-docsectiontext>
            <p>
                Use the session's content gateway for interactive label changes. A <i>label</i> command adds the supplied ID or replaces the label with that ID on the owner. A <i>remove-label</i> command removes the identified label. These commands
                apply to node and connector owners and preserve the editor's content/label permissions.
            </p>
        </app-docsectiontext>
        <div class="card p-0! overflow-hidden">
            @for (current of [store()]; track current) {
                <p-diagram-root [navigationOptions]="{ fitMaxZoom: 1.15 }" #root="pDiagramRoot" [store]="current" pageId="page" (commit)="revision.set($event.revision)">
                    <div class="controls p-4 flex flex-wrap items-end gap-3 min-w-0" role="group" aria-label="Label editing controls">
                        <div class="editing-controls flex flex-wrap items-end gap-2 min-w-0 max-[600px]:w-full">
                            <div class="field grid gap-1 min-w-0 max-w-full text-sm leading-normal">
                                <label class="grid gap-1 min-w-0 max-w-full text-sm leading-normal" for="label-edit-action">Action</label
                                ><p-select
                                    class="w-44 max-w-full"
                                    inputId="label-edit-action"
                                    ariaLabel="Label action"
                                    [options]="actionOptions"
                                    optionLabel="label"
                                    optionValue="value"
                                    [ngModel]="action()"
                                    (ngModelChange)="action.set($event)"
                                    appendTo="body"
                                />
                            </div>
                            <div class="field grid gap-1 min-w-0 max-w-full text-sm leading-normal">
                                <label class="grid gap-1 min-w-0 max-w-full text-sm leading-normal" for="label-edit-text">Label text</label
                                ><input style="width: 13rem" class="max-w-full" pInputText id="label-edit-text" [ngModel]="text()" (ngModelChange)="text.set($event)" [disabled]="action() === 'remove'" />
                            </div>
                            <button pButton class="demo-action" type="button" (click)="apply(root)">Apply label action</button>
                        </div>
                        <div class="secondary-controls flex flex-wrap items-end gap-2 min-w-0 max-[600px]:w-full" role="group" aria-label="History, view and reset">
                            <button pButton severity="secondary" class="demo-action" type="button" [outlined]="true" pDiagramCommand="undo">Undo</button
                            ><button pButton severity="secondary" class="demo-action" type="button" [outlined]="true" pDiagramCommand="fit">Fit</button
                            ><button pButton severity="secondary" class="demo-action" type="button" [outlined]="true" (click)="reset()">Reset</button>
                        </div>
                    </div>
                    <p class="guidance px-4 pt-0 pb-4 m-0 wrap-anywhere">Apply adds, updates or removes a label through the content gateway. You can also double-click a label or focus it and press Enter/F2; Enter commits and Escape cancels.</p>

                    <ng-container *pDiagramNodeDef="'task'"></ng-container>
                    <p-diagram-viewport class="min-h-[560px]! text-sm leading-[1.4] max-[600px]:min-h-[420px]!" label="Label editing canvas" [autoFit]="true" />
                    <p class="feedback px-4 py-3 m-0 wrap-anywhere max-h-24 overflow-auto text-sm leading-normal" role="status" aria-live="polite">{{ savedText() }} · {{ feedback() }}</p>
                </p-diagram-root>
            }
        </div>
        <app-code></app-code>
        <app-docsectiontext>
            <p>
                Choose <strong>Update title</strong>, enter text, then <strong>Apply label action</strong>. Choose <strong>Add/update note</strong> to create the second label; applying again updates that same ID. Choose
                <strong>Remove note</strong> to remove it, then <strong>Undo</strong> to restore it. Attempting to remove a missing label reports the gateway outcome in the feedback area.
            </p>
        </app-docsectiontext>
        <app-code [code]="code1" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p>
                The complete demo defines <i>root</i> through <i>#root="pDiagramRoot"</i> and shows the matching remove command and diagnostics. Replace a label with its full desired record; preserve other fields when only changing text or layout.
                Saved changes participate in Undo. The toolbar's text and action choices are local state until Apply runs.
            </p>
            <p><strong>Inline editing and rollback</strong></p>
            <p>
                Click a displayed label to select its owner and that exact label in the inspector. Drag a node label to move its node. Double-click a label, or focus its edit button and press Enter, F2 or Space. The native
                <strong>Label text</strong> textarea edits a content draft. Enter commits, Shift+Enter adds a newline, and Escape cancels. IME composition retains the input keys until composition finishes. Undo restores a committed label; Escape
                restores a draft without creating a history step.
            </p>
            <p>Read-only, locked or restricted owners can reject editing through the same content policy. External model changes can make a draft stale; the gateway owns that outcome rather than the application overwriting a newer saved record.</p>
        </app-docsectiontext>
    `,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class LabelsAddUpdateOrRemoveDoc {
    code1 = {
        typescript: `const result = root.session().content.execute({
    kind: 'label',
    ownerId: 'owner',
    label: {
        id: 'note',
        text: 'Waiting',
        position: { x: 115, y: 150 },
        align: 'center',
        verticalAlign: 'top'
    }
});`
    };

    readonly store = signal(createStore());
    readonly revision = signal(0);
    readonly feedback = signal('Ready.');
    readonly action = signal<'update' | 'add' | 'remove'>('update');
    readonly text = signal('Reviewed');
    readonly actionOptions = [
        { label: 'Update title', value: 'update' },
        { label: 'Add/update note', value: 'add' },
        { label: 'Remove note', value: 'remove' }
    ];
    savedText(): string {
        this.revision();

        return this.store()
            .getSnapshot()
            .nodes[0].labels.map((label) => `${label.id}: ${label.text}`)
            .join(' · ');
    }
    apply(root: DiagramRoot): void {
        const editor = root.session().content;
        const result =
            this.action() === 'remove'
                ? editor.execute({ kind: 'remove-label', ownerId: 'owner', labelId: 'edit-note' })
                : editor.execute({
                      kind: 'label',
                      ownerId: 'owner',
                      label:
                          this.action() === 'add'
                              ? { id: 'edit-note', text: this.text(), position: { x: 115, y: 150 }, align: 'center', verticalAlign: 'top' }
                              : { id: 'edit-title', text: this.text(), position: { x: 0, y: 0 }, layout: 'centered-inside' }
                  });

        this.feedback.set(result.diagnostics[0]?.message ?? `Label action: ${result.status}.`);
    }
    constructor() {
        inject(DestroyRef).onDestroy(() => this.store().dispose());
    }
    reset(): void {
        const previous = this.store();

        this.store.set(createStore());
        previous.dispose();
        this.revision.set(0);
        this.action.set('update');
        this.text.set('Reviewed');
        this.feedback.set('Original model, history and view restored.');
    }
}
