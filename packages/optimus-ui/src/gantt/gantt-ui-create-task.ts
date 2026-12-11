import { ChangeDetectionStrategy, Component, ElementRef, inject } from '@angular/core';
import { ButtonDirective } from '@openng/optimus-ui/button';
import { Dialog } from '@openng/optimus-ui/dialog';
import { InputText } from '@openng/optimus-ui/inputtext';
import { GanttTaskCreateModel } from './gantt-form-toolbar';
import { GanttDatePickerUI, GanttEditorStylesUI } from './gantt-ui-shared';
import { GANTT_CREATE_TASK_UI_CSS } from './gantt-ui-styles';

/**
 * The add-task dialog of the copied toolbar: a name, an optional start and an optional duration in days. It provides its own `GanttTaskCreateModel`; the toolbar opens it with `open(button)`.
 *
 * @group Components
 */
@Component({
    selector: 'gantt-task-create-dialog-ui',
    standalone: true,
    imports: [ButtonDirective, Dialog, InputText, GanttDatePickerUI, GanttEditorStylesUI],
    providers: [GanttTaskCreateModel],
    template: `
        <gantt-editor-styles-ui />
        <p-dialog
            [visible]="model.visible()"
            [header]="text().newTask"
            [modal]="true"
            [draggable]="false"
            [resizable]="false"
            [closable]="!model.saving()"
            [closeOnEscape]="!model.saving()"
            appendTo="body"
            (visibleChange)="$event ? null : model.dismiss()"
            (onHide)="model.restoreFocus(host.nativeElement)"
        >
            @if (model.fields(); as fields) {
                <form class="gantt-create-task-form" novalidate [id]="model.id" (submit)="submit($event)" (keydown)="model.escape($event)">
                    <label class="gantt-editor-field gantt-editor-field-label">
                        {{ text().name }}
                        <input
                            pInputText
                            type="text"
                            class="gantt-editor-control"
                            name="name"
                            data-gantt-create-name
                            [value]="fields.name ?? ''"
                            [disabled]="model.saving()"
                            [attr.aria-invalid]="model.invalid('name') ? 'true' : null"
                            [attr.aria-describedby]="model.errorId"
                            (input)="model.update('name', $any($event.target).value)"
                        />
                    </label>
                    <div class="gantt-editor-field gantt-editor-field-label">
                        <label [for]="model.id + '-start'">{{ text().start }} ({{ model.zone() }})</label>
                        <gantt-date-picker-ui
                            [inputId]="model.id + '-start'"
                            [label]="text().start + ' (' + model.zone() + ')'"
                            [value]="fields.start"
                            [disabled]="model.saving()"
                            [invalid]="model.invalid('start')"
                            (valueChange)="model.update('start', $event)"
                        />
                    </div>
                    <label class="gantt-editor-field gantt-editor-field-label">
                        {{ text().duration }} (days)
                        <input
                            pInputText
                            type="text"
                            inputmode="decimal"
                            class="gantt-editor-control"
                            name="duration"
                            [value]="fields.duration?.value ?? ''"
                            [disabled]="model.saving()"
                            [attr.aria-invalid]="model.invalid('duration') ? 'true' : null"
                            [attr.aria-describedby]="model.errorId"
                            (input)="model.update('duration', $any($event.target).value)"
                        />
                    </label>
                    <div class="gantt-create-task-feedback" [id]="model.errorId" role="status" aria-live="polite" aria-atomic="true">
                        @for (message of model.messages(); track $index) {
                            <p class="gantt-editor-message">{{ message }}</p>
                        }
                    </div>
                </form>
            }
            <ng-template #footer>
                <div class="gantt-editor-actions">
                    <button pButton type="button" severity="secondary" class="gantt-create-task-close" [outlined]="true" [disabled]="model.saving()" (click)="model.dismiss()">{{ text().cancel }}</button>
                    <button pButton type="submit" class="gantt-create-task-save" [attr.form]="model.id" [disabled]="!model.canSave()">{{ text().save }}</button>
                </div>
            </ng-template>
        </p-dialog>
    `,
    styles: [GANTT_CREATE_TASK_UI_CSS],
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class GanttTaskCreateDialogUI {
    protected readonly model = inject(GanttTaskCreateModel);
    protected readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
    protected readonly text = this.model.text;

    /** Opens the dialog for the button that invoked it. Returns false when it is already open or the root cannot add a task. */
    open(invoker: HTMLButtonElement): boolean {
        return this.model.open(invoker);
    }

    /** Whether the root can add a task. */
    get available(): boolean {
        return this.model.available();
    }

    protected submit(event: Event): void {
        event.preventDefault();
        void this.model.save();
    }
}
