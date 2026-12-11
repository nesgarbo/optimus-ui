import { Code } from '@/domain/code';

export const code: Code = {
    typescript: `import { ChangeDetectionStrategy, Component, ViewEncapsulation } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Search } from '@primeicons/angular/search';
import { type GanttColumn, type GanttReadonly, type GanttRootPayload } from '@openng/optimus-ui/gantt';
import { GanttModule } from '@openng/optimus-ui/gantt';
import { IconField } from '@openng/optimus-ui/iconfield';
import { InputIcon } from '@openng/optimus-ui/inputicon';
import { InputText } from '@openng/optimus-ui/inputtext';
import { SelectButton } from '@openng/optimus-ui/selectbutton';
import { Tag } from '@openng/optimus-ui/tag';
import { ScenarioLayout } from '@/doc/gantt/shared/GanttScenarioLayout';
import { launchPlan, projectId, taskColumn } from '@/doc/gantt/shared/LaunchPlan';

const statusOf = (data: unknown) => (data as Record<string, unknown> | undefined)?.['launch:status'];
const workItems = launchPlan.tasks.filter((task) => task.kind === 'task');

@Component({
    selector: 'review-filter-toolbar-demo',
    imports: [FormsModule, GanttModule, IconField, InputIcon, InputText, SelectButton, Tag, ScenarioLayout, Search],
    standalone: true,
    template: \`
        <p-gantt-root scenarioLayout class="review-filter-plan" [value]="plan" [projectId]="projectId" [columns]="columns" [showDefaultDiagnostics]="false" [rowHeight]="44">
            <p-gantt-toolbar label="Review filters">
                <div *pGanttToolbarDef="let toolbar" class="review-filters">
                    <p-selectbutton ariaLabel="Review status" [options]="views" optionLabel="name" optionValue="value" [allowEmpty]="false" [ngModel]="statusFilter(toolbar)" (ngModelChange)="setStatus(toolbar, $event)" size="small">
                        <ng-template #item let-option>
                            <span class="review-view">
                                {{ option.label }}
                                <span class="review-count">{{ option.count }}</span>
                            </span>
                        </ng-template>
                    </p-selectbutton>
                    <p-iconfield class="review-search">
                        <p-inputicon><svg data-p-icon="search" aria-hidden="true"></svg></p-inputicon>
                        <input type="search" pInputText pSize="small" placeholder="Find work" aria-label="Find work" [value]="toolbar.projection.search" (input)="search(toolbar, $event)" />
                    </p-iconfield>
                </div>
            </p-gantt-toolbar>
            <ng-container *pGanttCellDef="'status'; let cell">
                @if (cell.value) {
                    <p-tag [value]="'' + cell.value" [severity]="severity(cell.value)" [rounded]="true" />
                } @else {
                    <span class="review-empty">—</span>
                }
            </ng-container>
            <p-gantt-workspace>
                <p-gantt-grid label="Filtered work items" />
                <p-gantt-timeline label="Filtered review schedule" [cellWidth]="112" />
            </p-gantt-workspace>
        </p-gantt-root>
    \`,
    styles: \`
        .review-filter-plan .review-filters {
            display: flex;
            flex-wrap: wrap;
            align-items: center;
            justify-content: space-between;
            gap: 0.5rem 1rem;
            inline-size: 100%;
            min-inline-size: 0;
            container: review-filters / inline-size;
        }
        .review-filter-plan .review-view {
            display: inline-flex;
            align-items: center;
            gap: 0.5rem;
            white-space: nowrap;
        }
        .review-filter-plan .review-count {
            min-inline-size: 1.25rem;
            padding: 0 0.375rem;
            border-radius: 999px;
            background: color-mix(in srgb, currentColor 12%, transparent);
            font-size: 0.75rem;
            line-height: 1.25rem;
            text-align: center;
            font-variant-numeric: tabular-nums;
        }
        .review-filter-plan .review-search {
            flex: 0 1 15rem;
            min-inline-size: 10rem;
        }
        .review-filter-plan .review-search input {
            inline-size: 100%;
        }
        .review-filter-plan .review-search svg {
            inline-size: 0.875rem;
            block-size: 0.875rem;
        }
        .review-filter-plan p-tag {
            --p-tag-font-size: 0.75rem;
            --p-tag-padding: 0.125rem 0.5rem;
        }
        .review-filter-plan .review-empty {
            color: var(--p-text-muted-color);
        }
        @container review-filters (max-width: 22rem) {
            .review-filter-plan .review-filters p-selectbutton {
                --p-togglebutton-content-sm-padding: 0.125rem 0.375rem;
            }
            .review-filter-plan .review-view {
                gap: 0.375rem;
            }
        }
    \`,
    changeDetection: ChangeDetectionStrategy.OnPush,
    encapsulation: ViewEncapsulation.None
})
export class ReviewFilterToolbarDemo {
    readonly plan = launchPlan;
    readonly projectId = projectId;
    readonly columns = [taskColumn, { id: 'status', header: 'Status', width: 120, value: { kind: 'custom', fieldId: 'status' } }] satisfies readonly GanttColumn[];
    readonly views = [{ label: 'All work', value: 'all', count: workItems.length }, ...['In review', 'In progress'].map((status) => ({ label: status, value: status, count: workItems.filter((task) => statusOf(task.data) === status).length }))].map(
        (view) => ({ ...view, name: \`\${view.label}, \${view.count} \${view.count === 1 ? 'item' : 'items'}\` })
    );

    statusFilter(toolbar: GanttReadonly<GanttRootPayload>): string {
        const filter = toolbar.projection.filter;

        return filter?.kind === 'condition' && typeof filter.value === 'string' ? filter.value : 'all';
    }

    setStatus(toolbar: GanttReadonly<GanttRootPayload>, status: string): void {
        const { filter: _filter, ...projection } = toolbar.projection;

        toolbar.actions.setProjection(status === 'all' ? projection : { ...projection, filter: { kind: 'condition', columnId: 'status', operator: 'eq', value: status } });
    }

    search(toolbar: GanttReadonly<GanttRootPayload>, event: Event): void {
        const input = event.target as HTMLInputElement;

        toolbar.actions.setProjection({ ...toolbar.projection, search: input.value });
    }

    severity(value: unknown): 'warn' | 'info' | 'secondary' {
        return value === 'In review' ? 'warn' : value === 'In progress' ? 'info' : 'secondary';
    }
}`
};
