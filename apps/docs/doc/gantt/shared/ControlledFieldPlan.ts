import { Directive, DestroyRef, computed, inject, signal, viewChild } from '@angular/core';
import {
    GanttRoot,
    createGanttStore,
    previewGanttPaste,
    type GanttEditorPayload,
    type GanttPastePreview,
    type GanttProposal,
    type GanttReadonly,
    type GanttSaveCheckpoint,
    type GanttStore,
    type GanttTaskRecord,
    type GanttDiagnostic,
    type GanttTaskRef
} from '@openng/optimus-ui/gantt';
import { fieldColumns, fieldModel } from '@/doc/gantt/shared/field-model';

const dateFormat = new Intl.DateTimeFormat('en-GB', { timeZone: 'UTC', day: 'numeric', month: 'short', year: 'numeric' });

/** Controls of the field plan: edit, review the host proposal, draft and paste. */
export const fieldPlanControls = `
    <gantt-demo-controls label="Field plan controls">
        <gantt-demo-scale [(scale)]="layout.scale" />
        <button #editSurvey pButton severity="secondary" type="button" (click)="root().getActions().edit(survey)" [outlined]="true">Edit survey</button>
        <button pButton severity="secondary" type="button" [disabled]="!proposal()" (click)="approve($event, editSurvey)" [outlined]="true">Accept remote proposal</button>
        <button pButton severity="secondary" type="button" [disabled]="!proposal()" (click)="reject($event, editSurvey)" [outlined]="true">Reject remote proposal</button>
        <button pButton severity="secondary" type="button" [disabled]="!rejectedProposal()" (click)="stale()" [text]="true">Deliver stale acknowledgement</button>
        <button pButton severity="secondary" type="button" (click)="root().getActions().undo()" [disabled]="!publication().canUndo" [text]="true">Undo</button>
        <gantt-demo-disclosure #draftTools label="Draft and paste">
            <ng-template #panelContent>
                <div class="grid gap-4">
                    <section class="grid gap-2" aria-label="Saved survey draft">
                        <label class="grid gap-1">Recoverable survey name<input pInputText [ngModel]="draft()" (ngModelChange)="draft.set($event)" /></label>
                        <button pButton severity="secondary" type="button" [disabled]="!!proposal()" (click)="submitDraft(draftTools)" [outlined]="true">Propose saved draft</button>
                    </section>
                    <section class="grid gap-2" aria-label="Paste changes">
                        <label class="grid gap-1">Tab-separated name and duration in hours<textarea pTextarea rows="3" [ngModel]="pasteText()" (ngModelChange)="replacePaste($event)"></textarea></label>
                        <div class="flex flex-wrap gap-2">
                            <button pButton severity="secondary" type="button" (click)="previewPaste()" [outlined]="true">Preview paste</button>
                            <button pButton severity="secondary" type="button" [disabled]="!paste() || !!proposal()" (click)="commitPaste(draftTools)" [outlined]="true">Propose preview</button>
                        </div>
                    </section>
                    <section class="flex flex-wrap gap-2" aria-label="Save accepted edits">
                        <button pButton severity="secondary" type="button" (click)="captureSave()" [outlined]="true">Capture save</button>
                        <button pButton severity="secondary" type="button" [disabled]="!checkpoint()" (click)="acknowledgeSave()" [outlined]="true">Acknowledge captured save</button>
                    </section>
                </div>
            </ng-template>
        </gantt-demo-disclosure>
    </gantt-demo-controls>
`;

/** The name editor of the field plan, mounted in a dialog. */
export const fieldPlanEditor = `
    <gantt-demo-editor-dialog #editorDialog header="Edit survey name" width="30rem" [dismissible]="!submittingName()">
        <p-gantt-editor>
            <ng-container *pGanttEditorDef="'name'; let editor">
                <ng-template [ganttDemoEditorSession]="editor" (opened)="editorDialog.open($event)" (closed)="editorDialog.close($event)">
                    <form ganttDemoInlineEditor [dismissible]="!submittingName()" class="grid w-full max-w-lg gap-3" (submit)="$event.preventDefault(); proposeName(editor)">
                        <label class="grid gap-1">Task name<input pInputText [ngModel]="editor.draft.name" [ngModelOptions]="{ standalone: true }" (ngModelChange)="updateName(editor, $event)" [readOnly]="submittingName()" /></label>
                        <gantt-demo-status>
                            @for (diagnostic of editor.diagnostics; track $index) { <p role="alert">{{ diagnostic.message }}</p> }
                        </gantt-demo-status>
                        <div class="flex flex-wrap gap-2">
                            <button pButton type="submit" [disabled]="submittingName() || !!proposal()">Propose name</button>
                            <button pButton severity="secondary" type="button" (click)="editor.cancel()" [disabled]="submittingName()" [outlined]="true">Cancel editing</button>
                        </div>
                    </form>
                </ng-template>
            </ng-container>
        </p-gantt-editor>
    </gantt-demo-editor-dialog>
`;

/** The status line below the field plan. */
export const fieldPlanStatus = `
    <gantt-demo-status>
        @let status = surveyStatus();
        <div>Accepted revision {{ publication().ref.context.editRevision }} · {{ publication().dirty ? 'Unsaved changes' : 'Saved' }} · Survey starts {{ status.start ?? '—' }} · Status date {{ status.statusDate ?? '—' }} · Physical {{ status.completion?.physical | percent }} · Work {{ status.completion?.work | percent }}</div>
        @if (proposal()) { <div>Proposal pending</div> }
        {{ message() }}
        @if (diagnostics()[0]; as issue) { <div role="alert">{{ issue.message }}</div> }
        <p-gantt-diagnostics />
    </gantt-demo-status>
`;

/** A host-controlled Store for the field plan: edits wait as proposals until the host accepts or rejects them. */
@Directive()
export class ControlledFieldPlan {
    readonly store: GanttStore = (() => {
        const created = createGanttStore(fieldModel, { calculation: { kind: 'project', projectId: 'delivery' }, mode: 'controlled' });

        if (!created.ok) throw new Error(created.diagnostics.map(({ message }) => message).join('\n'));

        return created.value;
    })();
    readonly root = viewChild.required(GanttRoot);
    readonly publication = signal(this.store.getPublication());
    readonly survey: GanttTaskRef = { projectId: 'delivery', taskId: 'survey' };
    readonly surveyStatus = computed(() => {
        this.publication();

        const { model, schedule } = this.store.getSnapshot();
        const { projectId, taskId } = this.survey;
        const start = schedule?.tasks.find(({ task }) => task.projectId === projectId && task.taskId === taskId)?.start;
        const statusDate = model.projects.find(({ id }) => id === projectId)?.statusDate;
        const completion = model.tasks.find((task) => task.projectId === projectId && task.id === taskId)?.completion;

        return { start: start ? dateFormat.format(new Date(start)) : null, statusDate: statusDate ? dateFormat.format(new Date(statusDate)) : null, completion };
    });
    readonly proposal = signal<GanttReadonly<GanttProposal> | null>(null);
    readonly submittingName = signal(false);
    readonly rejectedProposal = signal<GanttReadonly<GanttProposal> | null>(null);
    readonly checkpoint = signal<GanttSaveCheckpoint | null>(null);
    readonly paste = signal<GanttPastePreview | null>(null);
    readonly draft = signal('Survey site · 東京');
    readonly pasteText = signal('Survey revised\t4\nInstall revised\tnot a duration');
    readonly diagnostics = signal<readonly GanttDiagnostic[]>([]);
    readonly message = signal('Edit a name or propose a draft, then accept or reject it.');
    readonly columns = fieldColumns;

    constructor() {
        const unsubscribe = this.store.subscribe(() => this.publication.set(this.store.getPublication()));
        const unsubscribeProposals = this.store.subscribeProposals((proposal) => {
            this.proposal.set(proposal);
            this.message.set('Remote approval pending. Accept or reject the proposal.');
        });

        inject(DestroyRef).onDestroy(() => {
            this.paste()?.cancel();
            unsubscribe();
            unsubscribeProposals();
            this.store.dispose();
        });
    }

    updateName(editor: GanttEditorPayload, value: string): void {
        editor.setName(value);

        if (editor.task.id === this.survey.taskId) this.draft.set(value);
    }

    async proposeName(editor: GanttEditorPayload): Promise<void> {
        if (this.proposal() || this.submittingName()) return;

        this.submittingName.set(true);

        try {
            const result = await editor.submit();

            if (result.status === 'pending') editor.cancel();
        } finally {
            this.submittingName.set(false);
        }
    }

    async submitDraft(disclosure: { close(): void }): Promise<void> {
        if (this.proposal()) return;

        const survey = this.store.getSnapshot().model.tasks.find((task) => task.projectId === this.survey.projectId && task.id === this.survey.taskId);
        const result = await this.root()
            .getActions()
            .execute([{ kind: 'put', collection: 'tasks', record: { ...(survey as GanttTaskRecord), name: this.draft() } }]);

        this.diagnostics.set(result.diagnostics);

        if (result.status === 'pending') disclosure.close();
        else this.message.set(result.status);
    }

    approve(event: Event, returnFocus: HTMLElement): void {
        const proposal = this.proposal();

        if (!proposal) return;

        const result = this.store.acknowledge({
            transactionId: proposal.transaction.id,
            instanceId: proposal.instanceId,
            epoch: proposal.epoch,
            base: proposal.transaction.base,
            status: 'accepted',
            resultRevision: proposal.transaction.base.editRevision + 1
        });

        this.finishProposal(event, returnFocus, result.diagnostics, result.status === 'committed' ? 'Accepted. Grid, timeline, and history share this revision.' : result.status);
    }

    reject(event: Event, returnFocus: HTMLElement): void {
        const proposal = this.proposal();

        if (!proposal) return;

        this.rejectedProposal.set(proposal);

        const result = this.store.acknowledge({
            transactionId: proposal.transaction.id,
            instanceId: proposal.instanceId,
            epoch: proposal.epoch,
            base: proposal.transaction.base,
            status: 'rejected',
            diagnostics: [
                {
                    code: 'remote-rejected',
                    severity: 'error',
                    category: 'conflict',
                    message: 'The remote reviewer rejected this edit. Your draft is retained; correct it and submit again.',
                    path: 'tasks',
                    entities: [{ kind: 'task', id: 'survey', projectId: 'delivery' }],
                    recoveries: [{ id: 'retry', label: 'Correct and retry', action: 'retry' }]
                }
            ]
        });

        this.finishProposal(event, returnFocus, result.diagnostics, 'Rejected. The name is available under Draft and paste.');
    }

    private finishProposal(event: Event, returnFocus: HTMLElement, diagnostics: readonly GanttDiagnostic[], message: string): void {
        if (event.currentTarget === returnFocus.ownerDocument.activeElement) returnFocus.focus();

        this.proposal.set(null);
        this.diagnostics.set(diagnostics);
        this.message.set(message);
    }

    stale(): void {
        const proposal = this.rejectedProposal();

        if (!proposal) return;

        const result = this.store.acknowledge({
            transactionId: proposal.transaction.id,
            instanceId: proposal.instanceId,
            epoch: proposal.epoch,
            base: proposal.transaction.base,
            status: 'accepted',
            resultRevision: proposal.transaction.base.editRevision + 1
        });

        this.message.set(`Late acknowledgement: ${result.status}. Accepted name: ${this.store.getSnapshot().model.tasks.find((task) => task.projectId === this.survey.projectId && task.id === this.survey.taskId)?.name}.`);
    }

    replacePaste(text: string): void {
        this.paste()?.cancel();
        this.paste.set(null);
        this.pasteText.set(text);
    }

    async previewPaste(): Promise<void> {
        this.paste()?.cancel();
        this.paste.set(null);

        const result = await previewGanttPaste(this.store, this.pasteText(), {
            projectId: 'delivery',
            target: [this.survey, { projectId: 'delivery', taskId: 'install' }],
            columns: [{ field: 'name' }, { field: 'duration', unit: 'hour' }],
            formulaPolicy: 'reject'
        });

        this.diagnostics.set(result.diagnostics);

        if (result.ok) this.paste.set(result.value);

        this.message.set(result.ok ? 'Both records are valid. Review before proposing the atomic edit.' : 'The entire paste was rejected. Correct the invalid duration; no row changed.');
    }

    async commitPaste(disclosure: { close(): void }): Promise<void> {
        const result = await this.paste()?.commit();

        this.paste.set(null);

        if (result?.status === 'pending') disclosure.close();
        else if (result) this.message.set(result.status);
    }

    captureSave(): void {
        this.checkpoint.set(this.store.createSaveCheckpoint());
        this.message.set('Captured this accepted revision. Later edits stay dirty when this save returns.');
    }

    acknowledgeSave(): void {
        const checkpoint = this.checkpoint();

        if (!checkpoint) return;

        const result = this.store.acknowledgeSave(checkpoint, { authority: 'field-service', token: `revision-${checkpoint.context.editRevision}` });

        this.message.set(result.ok ? 'Save acknowledged for the captured content only.' : result.diagnostics.map(({ message }) => message).join(' '));
    }
}
