import { Code } from '@/domain/code';

export const code: Code = {
    typescript: `import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { SortAlt } from '@primeicons/angular/sort-alt';
import { SortAmountDown } from '@primeicons/angular/sort-amount-down';
import { SortAmountUpAlt } from '@primeicons/angular/sort-amount-up-alt';
import { type GanttColumn, type GanttHeaderPayload, type GanttProjection, type GanttReadonly } from '@openng/optimus-ui/gantt';
import { GanttModule } from '@openng/optimus-ui/gantt';
import { AvatarModule } from '@openng/optimus-ui/avatar';
import { ButtonModule } from '@openng/optimus-ui/button';
import { ProgressBar } from '@openng/optimus-ui/progressbar';
import { completion, launchPlan, projectId, taskBrief, taskColumn } from '@/doc/gantt/shared/LaunchPlan';

@Component({
    selector: 'grid-content-demo',
    imports: [GanttModule, AvatarModule, ButtonModule, ProgressBar, SortAlt, SortAmountDown, SortAmountUpAlt],
    standalone: true,
    template: \`
        <p-gantt-root class="work-register" [value]="plan" [projectId]="projectId" [columns]="columns" [showDefaultDiagnostics]="false" [rowHeight]="52" [(projection)]="projection">
            <ng-container *pGanttHeaderDef="'grid'; let header">
                @if (header.column; as column) {
                    <button
                        pButton
                        class="column-label"
                        type="button"
                        size="small"
                        severity="secondary"
                        [text]="true"
                        [class.column-sorted]="sortId === column.id"
                        [attr.aria-label]="'Sort by ' + column.header"
                        [attr.aria-pressed]="sortId === column.id"
                        [attr.aria-description]="sortId === column.id ? (ascending ? 'Ascending' : 'Descending') : null"
                        (click)="sort(header)"
                    >
                        <span pButtonLabel>{{ column.header }}</span>
                        @if (sortId !== column.id) {
                            <svg data-p-icon="sort-alt" pButtonIcon aria-hidden="true"></svg>
                        } @else if (ascending) {
                            <svg data-p-icon="sort-amount-up-alt" pButtonIcon aria-hidden="true"></svg>
                        } @else {
                            <svg data-p-icon="sort-amount-down" pButtonIcon aria-hidden="true"></svg>
                        }
                    </button>
                }
            </ng-container>

            <span *pGanttCellDef="'task'; let cell" class="work-item">
                @if (brief(cell.task.id); as item) {
                    <p-avatar [label]="item.lead" shape="circle" aria-hidden="true" />
                    <span class="work-caption">
                        <strong [title]="cell.task.name">{{ cell.task.name }}</strong>
                        <small [title]="item.owner">{{ item.owner }}</small>
                    </span>
                } @else {
                    <strong class="work-caption" [class.work-phase]="cell.task.kind === 'summary'" [title]="cell.task.name">{{ cell.task.name }}</strong>
                }
            </span>

            <ng-container *pGanttCellDef="'status'; let cell">
                @if (statusText(cell.value); as status) {
                    <span class="review-cell" [attr.data-status]="status">
                        <span class="review-status">{{ status }}</span>
                        <span class="review-meter">
                            <p-progressbar [value]="progress(cell.task)" [showValue]="false" [attr.aria-label]="cell.task.name + ' completion'" />
                            <span>{{ progress(cell.task) }}%</span>
                        </span>
                    </span>
                } @else {
                    <span class="register-empty" aria-label="No review status">—</span>
                }
            </ng-container>

            <ng-container *pGanttCellDef="'finish'; let cell">
                @if (cell.schedule?.finish; as finish) {
                    <time class="register-date" [attr.datetime]="finish">{{ day.format(date(finish)) }}</time>
                } @else {
                    <span class="register-empty">—</span>
                }
            </ng-container>

            <p-gantt-workspace>
                <p-gantt-grid label="Harbor work register" />
                <p-gantt-timeline label="Harbor schedule" [cellWidth]="104" />
            </p-gantt-workspace>
        </p-gantt-root>
    \`,
    styles: \`
        p-gantt-root.work-register {
            width: 100%;
            min-width: 0;
            contain: inline-size;
        }
        .work-register .column-label {
            max-width: 100%;
            font-weight: 600;
        }
        .work-register .column-sorted {
            color: var(--p-text-color);
        }
        .work-register .column-sorted svg {
            color: var(--p-primary-color);
        }
        .work-register .column-label span,
        .work-caption,
        .work-caption > * {
            overflow: hidden;
            text-overflow: ellipsis;
            white-space: nowrap;
        }
        .work-item {
            display: inline-flex;
            align-items: center;
            gap: 0.625rem;
            min-width: 0;
        }
        .work-item p-avatar {
            flex: none;
            --p-avatar-width: 1.75rem;
            --p-avatar-height: 1.75rem;
            --p-avatar-font-size: 0.6875rem;
            --p-avatar-background: var(--p-highlight-background);
            --p-avatar-color: var(--p-highlight-color);
        }
        .work-caption {
            display: grid;
            gap: 0.125rem;
            line-height: 1.2;
        }
        .work-caption strong,
        strong.work-caption {
            font-weight: 500;
        }
        strong.work-phase {
            font-weight: 600;
        }
        .work-caption small {
            color: var(--p-text-muted-color);
            font-size: 0.75rem;
        }
        .review-cell {
            --review-color: var(--p-primary-color);
            display: grid;
            gap: 0.375rem;
            min-inline-size: 0;
            inline-size: 100%;
        }
        .review-cell[data-status='In review'] {
            --review-color: light-dark(var(--p-amber-500), var(--p-amber-400));
        }
        .review-cell[data-status='Scheduled'] {
            --review-color: var(--p-text-muted-color);
        }
        .review-status {
            display: inline-flex;
            align-items: center;
            gap: 0.375rem;
            font-size: 0.75rem;
            font-weight: 500;
        }
        .review-status::before {
            content: '';
            inline-size: 0.5rem;
            block-size: 0.5rem;
            border-radius: 50%;
            background: var(--review-color);
        }
        .review-meter {
            display: flex;
            align-items: center;
            gap: 0.5rem;
        }
        .review-meter p-progressbar {
            flex: 1 1 auto;
            max-inline-size: 5rem;
            --p-progressbar-height: 0.25rem;
            --p-progressbar-value-background: var(--review-color);
        }
        .review-meter span,
        .register-date {
            color: var(--p-text-muted-color);
            font-size: 0.75rem;
            font-variant-numeric: tabular-nums;
        }
        .register-empty {
            color: var(--p-text-muted-color);
        }
    \`,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class GridContentDemo {
    readonly plan = launchPlan;
    readonly projectId = projectId;
    readonly brief = taskBrief;
    readonly progress = completion;
    readonly columns = [
        { ...taskColumn, width: 184 },
        { id: 'status', header: 'Review', width: 136, value: { kind: 'custom', fieldId: 'status' } },
        { id: 'finish', header: 'Due', width: 84, value: { kind: 'builtin', field: 'finish' } }
    ] satisfies readonly GanttColumn[];
    readonly projection = signal<GanttProjection>({ sort: [], groupBy: [], columns: [], search: '' });
    readonly day = new Intl.DateTimeFormat('en', { timeZone: 'UTC', month: 'short', day: 'numeric' });

    get sortId() {
        return this.projection().sort[0]?.columnId;
    }

    get ascending() {
        return this.projection().sort[0]?.direction === 'asc';
    }

    sort(header: GanttReadonly<GanttHeaderPayload>): void {
        if (!header.column) return;

        const columnId = header.column.id;
        const ascending = this.sortId !== columnId || !this.ascending;

        header.actions.setProjection({ ...this.projection(), sort: [{ columnId, direction: ascending ? 'asc' : 'desc' }] });
    }

    statusText(value: unknown): string {
        return typeof value === 'string' ? value : '';
    }

    date(value: string): Date {
        return new Date(value);
    }
}`
};
