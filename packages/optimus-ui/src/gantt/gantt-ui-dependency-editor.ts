import { ChangeDetectionStrategy, Component, computed } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ButtonDirective } from '@openng/optimus-ui/button';
import { PlusIcon } from '@openng/optimus-ui/icons/plus';
import { TrashIcon } from '@openng/optimus-ui/icons/trash';
import { InputGroup } from '@openng/optimus-ui/inputgroup';
import { InputText } from '@openng/optimus-ui/inputtext';
import { Select } from '@openng/optimus-ui/select';
import type { GanttDependencyRecord } from '@openng/optimus-ui/types/gantt';
import { GanttDependencyEditorModel, type GanttDependencyLink } from './gantt-form-dependency';
import { GanttEditorStylesUI } from './gantt-ui-shared';

/**
 * The copied dependency editor: the links of the edited task with a remove button each, and a form that adds one. A change applies at once, without the task editor's own save. Place it
 * inside `p-gantt-editor`, or let `gantt-task-editor-ui` show it in its Dependencies tab.
 *
 * @group Components
 */
@Component({
    selector: 'gantt-dependency-editor-ui',
    standalone: true,
    imports: [FormsModule, ButtonDirective, InputGroup, InputText, Select, PlusIcon, TrashIcon, GanttEditorStylesUI],
    template: `
        <gantt-editor-styles-ui />
        <section aria-label="Task dependencies" class="gantt-dependency-editor">
            <div class="gantt-dependency-header">
                <div class="gantt-editor-field-content">
                    <h3 class="gantt-dependency-heading">
                        Linked tasks
                        <span class="gantt-dependency-count">{{ links().length }}</span>
                    </h3>
                    <p class="gantt-dependency-summary">{{ activeTask()?.name }}</p>
                </div>
                <button
                    pButton
                    severity="secondary"
                    type="button"
                    [outlined]="true"
                    data-gantt-add-dependency
                    [attr.aria-controls]="errorId + '-add'"
                    [attr.aria-expanded]="adding()"
                    [disabled]="!enabled() || !activeTask() || activeTask()?.kind === 'summary'"
                    (click)="setAdding(!adding())"
                >
                    <svg data-p-icon="plus" aria-hidden="true"></svg>
                    Add dependency
                </button>
            </div>
            <ul class="gantt-editor-records gantt-dependency-links">
                @for (link of links(); track link.dependency.id) {
                    <li class="gantt-dependency-link">
                        <div class="gantt-editor-field-content">
                            <p class="gantt-dependency-name">
                                {{ taskName(link.other) }}
                                <span class="gantt-dependency-project">· {{ projectName(link.other) }}</span>
                            </p>
                            <p class="gantt-editor-hint">{{ direction(link) }} · {{ relationship(link.dependency.type) }}</p>
                        </div>
                        <button
                            pButton
                            severity="secondary"
                            type="button"
                            [rounded]="true"
                            [text]="true"
                            data-gantt-remove-dependency
                            class="gantt-dependency-remove"
                            [disabled]="!enabled()"
                            [attr.aria-label]="'Remove dependency with ' + taskName(link.other) + ' (' + projectName(link.other) + ')'"
                            (click)="remove(link.dependency)"
                        >
                            <svg data-p-icon="trash" aria-hidden="true"></svg>
                        </button>
                    </li>
                }
            </ul>
            <div [id]="errorId + '-add'" [hidden]="!adding()" [attr.inert]="adding() ? null : ''">
                <fieldset class="gantt-editor-fieldset gantt-editor-fields-paired">
                    <label class="gantt-editor-field gantt-editor-field-label">
                        Predecessor
                        <p-select
                            data-gantt-predecessor
                            class="gantt-editor-control"
                            ariaLabel="Predecessor"
                            placeholder="Choose a predecessor"
                            [options]="$any(tasks())"
                            optionLabel="name"
                            optionValue="id"
                            filterBy="name,id"
                            [filter]="true"
                            ariaFilterLabel="Filter predecessors"
                            scrollHeight="192px"
                            appendTo="body"
                            [ngModel]="draft().predecessor"
                            (ngModelChange)="set('predecessor', $event ?? '')"
                        />
                    </label>
                    <label class="gantt-editor-field gantt-editor-field-label">
                        Relationship
                        <p-select
                            class="gantt-editor-control"
                            ariaLabel="Relationship"
                            [options]="relationshipOptions()"
                            optionLabel="label"
                            optionValue="value"
                            appendTo="body"
                            [ngModel]="draft().relationship"
                            (ngModelChange)="set('relationship', $event)"
                        />
                    </label>
                    <div class="gantt-editor-field gantt-editor-field-label">
                        <label [for]="errorId + '-add-lag'">Lag</label>
                        <p-inputgroup>
                            <input
                                pInputText
                                inputmode="decimal"
                                class="gantt-editor-field-content"
                                [id]="errorId + '-add-lag'"
                                [value]="draft().lag[draft().lagUnit]"
                                [attr.aria-invalid]="invalid('lag') ? 'true' : null"
                                [attr.aria-describedby]="errorId + '-add-lag-help'"
                                (input)="setLag($any($event.target).value)"
                            />
                            <p-select class="gantt-editor-unit" ariaLabel="Lag unit" [options]="lagUnitOptions()" optionLabel="label" optionValue="value" appendTo="body" [ngModel]="draft().lagUnit" (ngModelChange)="set('lagUnit', $event)" />
                        </p-inputgroup>
                        <p class="gantt-dependency-help" [id]="errorId + '-add-lag-help'">{{ lagHelp() }}</p>
                    </div>
                    <label class="gantt-editor-field gantt-editor-field-label">
                        Lag calendar
                        <p-select class="gantt-editor-control" ariaLabel="Lag calendar" [options]="calendarOptions()" optionLabel="label" optionValue="value" appendTo="body" [ngModel]="draft().calendar" (ngModelChange)="set('calendar', $event)" />
                    </label>
                </fieldset>
                <div class="gantt-editor-actions gantt-dependency-actions">
                    <button pButton severity="secondary" type="button" [outlined]="true" (click)="setAdding(false)">Cancel add</button>
                    <button pButton type="button" data-gantt-create-dependency [disabled]="!enabled() || draft().predecessor === ''" (click)="create($event)">Create dependency</button>
                </div>
            </div>
            <div [id]="errorId" role="status" aria-live="polite">
                @for (message of messages(); track $index) {
                    <p class="gantt-editor-message">{{ message }}</p>
                }
            </div>
        </section>
    `,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class GanttDependencyEditorUI extends GanttDependencyEditorModel {
    private readonly typeLabels = computed<Readonly<Record<GanttDependencyRecord['type'], string>>>(() => {
        const text = this.text();
        return { FS: `${text.finishToStart} (FS)`, SS: `${text.startToStart} (SS)`, FF: `${text.finishToFinish} (FF)`, SF: `${text.startToFinish} (SF)` };
    });

    protected readonly relationshipOptions = computed(() => this.relationships.map((value) => ({ label: this.typeLabels()[value], value })));

    protected readonly lagUnitOptions = computed(() => this.lagUnits.map((value) => ({ label: value === 'hours' ? 'Hours' : value === 'minutes' ? 'Minutes' : 'Percent', value })));

    protected readonly calendarOptions = computed(() => [
        { label: 'Successor calendar', value: 'successor' },
        { label: 'Predecessor calendar', value: 'predecessor' },
        { label: 'Project calendar', value: 'project' },
        ...this.calendars().map(({ id, name }) => ({ label: name, value: `named:${id}` }))
    ]);

    protected readonly lagHelp = computed(() => (this.draft().lagUnit === 'percent' ? 'Share of the predecessor working duration. Use a negative value to overlap.' : 'Working time. Use a negative value to overlap.'));

    protected relationship(type: GanttDependencyRecord['type']): string {
        return this.typeLabels()[type];
    }

    protected direction(link: GanttDependencyLink): string {
        return link.direction === 'predecessor' ? 'Predecessor' : 'Successor';
    }
}
