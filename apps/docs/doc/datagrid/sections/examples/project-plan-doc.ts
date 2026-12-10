import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';
import { Code } from '@/domain/code';
import { DgExamplesPlanningProjectPlanDemo } from '../../demos/examples-planning-project-plan-demo';

@Component({
    selector: 'dg-examples-project-plan-doc',
    standalone: true,
    imports: [AppDocSectionText, AppCode, RouterLink, DgExamplesPlanningProjectPlanDemo],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <div class="card">
            <data-grid-project-plan-demo />
        </div>
        <app-code [code]="demo0" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <h3 id="project-plan-try-it">Try it</h3>
            <ol>
                <li>Double click a Start date and pick another day; the bar, the phase above it and the finish date follow.</li>
                <li>Double click Done and type a percent; a task that falls behind turns At risk or Late.</li>
                <li>Press Undo to take back the edit.</li>
                <li>Switch the scale from Months to Weeks.</li>
            </ol>
            <h3 id="project-plan-how-it-is-built">How it is built</h3>
            <ul>
                <li><a [routerLink]="'/datagrid/tree'" fragment="overview" class="doc-link">Tree</a> for phases and tasks.</li>
                <li><a [routerLink]="'/datagrid/editing'" fragment="cell" class="doc-link">Editing</a> and <a [routerLink]="'/datagrid/editing'" fragment="undo-redo" class="doc-link">undo and redo</a> for the dates and progress.</li>
                <li><a [routerLink]="'/datagrid/columns'" fragment="frozen" class="doc-link">Frozen columns</a> for the Task column.</li>
            </ul>
        </app-docsectiontext>
    `
})
export class DgExamplesProjectPlanDoc {
    readonly demo0: Code = {
        typescript: `import { afterNextRender, ChangeDetectionStrategy, Component, computed, effect, ElementRef, signal, viewChild } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { applyCellChanges, type DataGridCellEditEvent, type DataGridFilterMeta, DataGridParts, DataGridRowToggleIconsUI, editingPlugin, historyPlugin, treePlugin } from '@openng/optimus-ui/datagrid';
import { Avatar } from '@openng/optimus-ui/avatar';
import { ButtonDirective } from '@openng/optimus-ui/button';
import { DatePicker } from '@openng/optimus-ui/datepicker';
import { IconField } from '@openng/optimus-ui/iconfield';
import { InputIcon } from '@openng/optimus-ui/inputicon';
import { InputNumber } from '@openng/optimus-ui/inputnumber';
import { InputText } from '@openng/optimus-ui/inputtext';
import { SelectButton } from '@openng/optimus-ui/selectbutton';
import { Tag } from '@openng/optimus-ui/tag';
import { ToggleSwitch } from '@openng/optimus-ui/toggleswitch';
import { addDays, createPlan, dayDiff, PLAN_DAYS, PLAN_WEEKS, planStart, type PlanRow, type PlanStatus, rollUpPlan, startOfDay } from '../data/plan';

type Zoom = 'weeks' | 'months';

const SEVERITY: Record<PlanStatus, 'success' | 'info' | 'warn' | 'danger' | 'secondary'> = { Done: 'success', 'On track': 'info', 'At risk': 'warn', Late: 'danger', Planned: 'secondary' };
const DAY_WIDTH: Record<Zoom, number> = { weeks: 16, months: 6 };
const FROZEN = 596;
const SHORT = new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric' });
const MONTH = new Intl.DateTimeFormat('en-US', { month: 'long' });
const initials = (name: string) =>
    name
        .split(' ')
        .map((part) => part[0])
        .join('')
        .slice(0, 2);

@Component({
    selector: 'data-grid-project-plan-demo',
    imports: [DataGridParts, DataGridRowToggleIconsUI, FormsModule, Avatar, ButtonDirective, DatePicker, IconField, InputIcon, InputNumber, InputText, SelectButton, Tag, ToggleSwitch],
    standalone: true,
    template: \`
        <div class="plan" [style.--day.px]="dayWidth()">
            <header class="bar">
                <div class="title">
                    <h3>Checkout Redesign</h3>
                    <span class="sub" role="status">{{ summary() }}</span>
                </div>
                <div class="tools">
                    <p-iconfield>
                        <p-inputicon><i class="pi pi-search" aria-hidden="true"></i></p-inputicon>
                        <input pInputText type="search" placeholder="Find a task or owner" aria-label="Find a task or owner" [ngModel]="search()" (ngModelChange)="search.set($event)" />
                    </p-iconfield>
                    <label class="switch"><p-toggleswitch [ngModel]="attention()" (ngModelChange)="attention.set($event)" inputId="plan-attention" /><span>Needs attention</span></label>
                    <p-selectbutton [options]="zooms" optionLabel="label" optionValue="value" [allowEmpty]="false" [ngModel]="zoom()" (ngModelChange)="zoom.set($event)" ariaLabel="Timeline scale" />
                    <button pButton type="button" severity="secondary" [outlined]="true" [disabled]="!grid.canUndo()" (click)="grid.undo()"><i class="pi pi-undo" aria-hidden="true"></i>Undo</button>
                    <button pButton type="button" severity="secondary" [outlined]="true" [disabled]="!grid.canRedo()" (click)="grid.redo()"><i class="pi pi-refresh" aria-hidden="true"></i>Redo</button>
                    <button pButton type="button" severity="secondary" [outlined]="true" (click)="grid.expandAllRows()"><i class="pi pi-chevron-down" aria-hidden="true"></i>Expand all</button>
                    <button pButton type="button" severity="secondary" [outlined]="true" (click)="grid.collapseAllRows()"><i class="pi pi-chevron-right p-data-grid-icon-flip" aria-hidden="true"></i>Collapse all</button>
                </div>
            </header>
            <p-data-grid-root
                #grid="pDataGrid"
                [data]="rows()"
                dataKey="id"
                [plugins]="plugins"
                ariaLabel="Checkout redesign plan by phase"
                editMode="cell"
                editTrigger="dblclick"
                [cellEditable]="editable"
                (cellEdit)="onCellEdit($event)"
                [globalFilter]="search()"
                [globalFilterFields]="['name', 'owner']"
                [filters]="filters()"
                [rowHeight]="44"
                [rowHover]="true"
            >
                <p-data-grid-table-container #box [style.height]="'var(--demo-grid-height, 560px)'">
                    <p-data-grid-table>
                        <p-data-grid-thead>
                            <p-data-grid-thead-row>
                                <p-data-grid-thead-cell field="name" [width]="276" frozen="start" [editable]="true">
                                    <p-data-grid-thead-title>Task</p-data-grid-thead-title>
                                </p-data-grid-thead-cell>
                                <p-data-grid-thead-cell field="owner" [hidden]="true"><p-data-grid-thead-title>Owner</p-data-grid-thead-title></p-data-grid-thead-cell>
                                <p-data-grid-thead-cell field="start" dataType="date" [width]="76" frozen="start" [editable]="true">
                                    <p-data-grid-thead-title>Start</p-data-grid-thead-title>
                                </p-data-grid-thead-cell>
                                <p-data-grid-thead-cell field="end" dataType="date" [width]="76" frozen="start" [editable]="true">
                                    <p-data-grid-thead-title>Finish</p-data-grid-thead-title>
                                </p-data-grid-thead-cell>
                                <p-data-grid-thead-cell field="progress" dataType="number" [width]="72" frozen="start" align="end" [editable]="true">
                                    <p-data-grid-thead-title>Done</p-data-grid-thead-title>
                                </p-data-grid-thead-cell>
                                <p-data-grid-thead-cell field="status" [width]="96" frozen="start">
                                    <p-data-grid-thead-title>Status</p-data-grid-thead-title>
                                </p-data-grid-thead-cell>
                                <p-data-grid-thead-cell field="timeline" [width]="timelineWidth()">
                                    <span class="scale" aria-hidden="true">
                                        @for (tick of ticks(); track tick.at) {
                                            <span class="tick" [style.inset-inline-start.px]="tick.at">{{ tick.label }}</span>
                                        }
                                    </span>
                                    <span class="p-hidden-accessible">Timeline, sixteen weeks from {{ short(origin) }}</span>
                                </p-data-grid-thead-cell>
                            </p-data-grid-thead-row>
                        </p-data-grid-thead>
                        <p-data-grid-tbody>
                            <p-data-grid-row *pDataGridRowDef="let item of rows()" [class]="item.kind">
                                <p-data-grid-cell field="name">
                                    <span class="node">
                                        <p-data-grid-row-toggle><p-data-grid-row-toggle-icons-ui /></p-data-grid-row-toggle>
                                        @if (item.kind === 'milestone') {
                                            <i class="gem" aria-hidden="true"></i>
                                        }
                                        <p-data-grid-cell-editor />
                                        <p-avatar class="who" [label]="initials(item.owner)" shape="circle" [attr.title]="item.owner" [attr.aria-label]="'Owner: ' + item.owner" role="img" />
                                    </span>
                                </p-data-grid-cell>
                                <p-data-grid-cell field="owner">{{ item.owner }}</p-data-grid-cell>
                                <p-data-grid-cell field="start">
                                    <p-data-grid-cell-editor>
                                        <p-data-grid-cell-editor-content #startEdit="pDataGridCellEditorContent">
                                            <p-datepicker [ngModel]="startEdit.value()" (ngModelChange)="startEdit.set($event)" (onSelect)="startEdit.commit()" dateFormat="M d" appendTo="body" size="small" fluid ariaLabel="Start" />
                                        </p-data-grid-cell-editor-content>
                                        <p-data-grid-cell-editor-display #startView="pDataGridCellEditorDisplay" field="start">{{ short(startView.value()) }}</p-data-grid-cell-editor-display>
                                    </p-data-grid-cell-editor>
                                </p-data-grid-cell>
                                <p-data-grid-cell field="end">
                                    <p-data-grid-cell-editor>
                                        <p-data-grid-cell-editor-content #endEdit="pDataGridCellEditorContent">
                                            <p-datepicker [ngModel]="endEdit.value()" (ngModelChange)="endEdit.set($event)" (onSelect)="endEdit.commit()" dateFormat="M d" appendTo="body" size="small" fluid ariaLabel="Finish" />
                                        </p-data-grid-cell-editor-content>
                                        <p-data-grid-cell-editor-display #endView="pDataGridCellEditorDisplay" field="end">{{ short(endView.value()) }}</p-data-grid-cell-editor-display>
                                    </p-data-grid-cell-editor>
                                </p-data-grid-cell>
                                <p-data-grid-cell field="progress">
                                    <p-data-grid-cell-editor>
                                        <p-data-grid-cell-editor-content #doneEdit="pDataGridCellEditorContent">
                                            <p-inputnumber [ngModel]="$any(doneEdit.value())" (ngModelChange)="doneEdit.set($event)" [min]="0" [max]="100" suffix="%" size="small" fluid ariaLabel="Done, percent" />
                                        </p-data-grid-cell-editor-content>
                                        <p-data-grid-cell-editor-display #doneView="pDataGridCellEditorDisplay">
                                            <span class="num">{{ item.kind === 'milestone' ? '' : doneView.value() + '%' }}</span>
                                        </p-data-grid-cell-editor-display>
                                    </p-data-grid-cell-editor>
                                </p-data-grid-cell>
                                <p-data-grid-cell field="status">
                                    <div class="flex h-full items-center"><p-tag [value]="item.status" [severity]="severity[item.status]" [rounded]="true" /></div>
                                </p-data-grid-cell>
                                <p-data-grid-cell field="timeline">
                                    <span class="lane" role="img" [attr.aria-label]="describe(item)">
                                        @if (todayAt() >= 0) {
                                            <i class="today" [style.inset-inline-start.px]="todayAt()"></i>
                                        }
                                        @if (item.kind === 'milestone') {
                                            <i class="gem" [attr.data-status]="item.status" [style.inset-inline-start.px]="offset(item.start) - 7"></i>
                                        } @else {
                                            <span class="span" [attr.data-status]="item.status" [style.inset-inline-start.px]="offset(item.start)" [style.inline-size.px]="width(item)">
                                                <i [style.inline-size.%]="item.progress"></i>
                                            </span>
                                        }
                                    </span>
                                </p-data-grid-cell>
                            </p-data-grid-row>
                        </p-data-grid-tbody>
                    </p-data-grid-table>
                </p-data-grid-table-container>
            </p-data-grid-root>
        </div>
    \`,
    styles: \`
        .bar {
            display: flex;
            flex-wrap: wrap;
            align-items: center;
            justify-content: space-between;
            gap: 0.75rem 1.5rem;
            margin-block-end: 0.75rem;
        }
        .title h3 {
            margin: 0;
            font-size: 1.125rem;
        }
        .sub {
            color: var(--p-text-muted-color);
            font-size: 0.875rem;
            font-variant-numeric: tabular-nums;
        }
        .tools {
            display: flex;
            flex-wrap: wrap;
            align-items: center;
            gap: 0.5rem;
        }
        .switch {
            display: inline-flex;
            align-items: center;
            gap: 0.5rem;
            margin-inline: 0.25rem;
        }
        .node {
            display: flex;
            align-items: center;
            gap: 0.5rem;
            min-inline-size: 0;
            block-size: 100%;
            line-height: 1.25rem;
        }
        .node p-data-grid-cell-editor {
            flex: 1;
            min-inline-size: 0;
            overflow: hidden;
            text-overflow: ellipsis;
            line-height: var(--px-data-grid-row-height);
        }
        .who {
            flex: none;
            scale: 0.8;
        }
        .phase .node {
            font-weight: 600;
        }
        .num {
            font-variant-numeric: tabular-nums;
        }
        .scale,
        .lane {
            position: relative;
            display: block;
            inline-size: 100%;
            block-size: 100%;
        }
        .tick {
            position: absolute;
            inset-block: 0;
            display: flex;
            align-items: center;
            padding-inline-start: 0.375rem;
            border-inline-start: 1px solid var(--p-content-border-color);
            color: var(--p-text-muted-color);
            font-size: 0.75rem;
            font-weight: 500;
            white-space: nowrap;
        }
        p-data-grid-cell[data-field='timeline'] {
            padding-inline: 0;
            background-image: repeating-linear-gradient(to right, transparent 0 calc(var(--day) * 5), color-mix(in srgb, var(--p-content-border-color) 30%, transparent) calc(var(--day) * 5) calc(var(--day) * 7));
        }
        p-data-grid-thead-cell[data-field='timeline'] {
            padding-inline: 0;
        }
        .today {
            position: absolute;
            inset-block: 0;
            inline-size: 2px;
            background: var(--p-primary-color);
        }
        .span {
            --tone: var(--p-sky-500);
            position: absolute;
            inset-block-start: 50%;
            block-size: 1.125rem;
            translate: 0 -50%;
            overflow: hidden;
            border-radius: 0.375rem;
            background: color-mix(in srgb, var(--tone) 28%, transparent);
            outline: 1px solid color-mix(in srgb, var(--tone) 55%, transparent);
            outline-offset: -1px;
        }
        .span i {
            display: block;
            block-size: 100%;
            background: var(--tone);
        }
        .phase .span {
            --tone: var(--p-text-color);
            block-size: 0.5rem;
            border-radius: 0.125rem;
        }
        [data-status='Done'] {
            --tone: var(--p-green-500);
        }
        [data-status='At risk'] {
            --tone: var(--p-amber-500);
        }
        [data-status='Late'] {
            --tone: var(--p-red-500);
        }
        [data-status='Planned'] {
            --tone: var(--p-surface-400);
        }
        .gem {
            --tone: var(--p-text-color);
            display: inline-block;
            flex: none;
            inline-size: 0.75rem;
            block-size: 0.75rem;
            rotate: 45deg;
            border-radius: 0.125rem;
            background: var(--tone);
        }
        .lane .gem {
            position: absolute;
            inset-block-start: calc(50% - 0.4375rem);
            inline-size: 0.875rem;
            block-size: 0.875rem;
        }

        p-avatar {
            line-height: normal;
            vertical-align: middle;
        }
    \`,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class ProjectPlanDemo {
    readonly plugins = [treePlugin({ parentKey: 'parent', defaultExpandedDepth: 2 }), editingPlugin(), historyPlugin()];
    readonly today = startOfDay(new Date());
    readonly origin = planStart(this.today);
    readonly rows = signal<PlanRow[]>(createPlan(this.today));
    readonly search = signal('');
    readonly attention = signal(false);
    readonly zoom = signal<Zoom>('months');
    readonly zooms: { label: string; value: Zoom }[] = [
        { label: 'Weeks', value: 'weeks' },
        { label: 'Months', value: 'months' }
    ];
    readonly severity = SEVERITY;
    readonly initials = initials;
    readonly dayWidth = computed(() => DAY_WIDTH[this.zoom()]);
    readonly timelineWidth = computed(() => PLAN_DAYS * this.dayWidth());
    readonly todayAt = computed(() => {
        const at = dayDiff(this.origin, this.today);

        return at >= 0 && at <= PLAN_DAYS ? at * this.dayWidth() : -1;
    });
    readonly filters = computed<DataGridFilterMeta>(() => (this.attention() ? { status: { value: ['Late', 'At risk'], matchMode: 'in' } } : {}));
    readonly ticks = computed(() => {
        const width = this.dayWidth();

        if (this.zoom() === 'weeks') return Array.from({ length: PLAN_WEEKS }, (_, week) => ({ at: week * 7 * width, label: SHORT.format(addDays(this.origin, week * 7)) }));

        const ticks = [{ at: 0, label: MONTH.format(this.origin) }];

        for (let day = 1; day < PLAN_DAYS; day++) {
            const date = addDays(this.origin, day);

            if (date.getDate() === 1) ticks.push({ at: day * width, label: MONTH.format(date) });
        }

        return ticks[1] && ticks[1].at < 64 ? ticks.slice(1) : ticks;
    });
    readonly summary = computed(() => {
        const tasks = this.rows().filter((row) => row.kind === 'task');
        const count = (status: PlanStatus) => tasks.filter((row) => row.status === status).length;
        const finish = new Date(Math.max(...this.rows().map((row) => row.end.getTime())));

        return \`\${tasks.length} tasks in five phases: \${count('Done')} done, \${count('At risk')} at risk, \${count('Late')} late. Finishes \${SHORT.format(finish)}.\`;
    });
    private readonly box = viewChild.required('box', { read: ElementRef<HTMLElement> });
    readonly editable = (row: PlanRow, field: string) => field === 'name' || (row.kind === 'task' && field !== 'status') || (row.kind === 'milestone' && field === 'start');

    constructor() {
        let rendered = false;

        const showToday = () => {
            const box = this.box().nativeElement;

            box.scrollTo({ left: Math.max(0, this.todayAt() - (box.clientWidth - FROZEN) * 0.75) });
        };

        afterNextRender(() => {
            rendered = true;
            showToday();
        });
        effect(() => {
            this.zoom();

            if (rendered) queueMicrotask(showToday);
        });
    }

    short(date: Date | null | undefined): string {
        return date ? SHORT.format(date) : '';
    }

    offset(date: Date): number {
        return dayDiff(this.origin, date) * this.dayWidth();
    }

    width(row: PlanRow): number {
        return Math.max(1, row.days) * this.dayWidth();
    }

    describe(row: PlanRow): string {
        if (row.kind === 'milestone') return \`\${row.name}, milestone on \${this.short(row.start)}, \${row.status}\`;

        return \`\${row.name}, \${this.short(row.start)} to \${this.short(row.end)}, \${row.progress}% done, \${row.status}\`;
    }

    onCellEdit(event: DataGridCellEditEvent): void {
        this.rows.update((rows) => {
            const before = new Map(rows.map((row) => [row.id, row]));
            const next = (applyCellChanges(rows, event.changes, 'id') as PlanRow[]).map((row) => {
                const was = before.get(row.id)!;

                if (row === was || row.kind === 'phase') return row;

                if (!(row.start instanceof Date) || !(row.end instanceof Date)) return was;

                if (row.start.getTime() !== was.start.getTime()) return { ...row, end: addDays(row.start, was.days) };

                return row.end < row.start ? { ...row, end: addDays(row.start, 1) } : row;
            });

            return rollUpPlan(next, this.today);
        });
    }
}`
    };
}
