import { ChangeDetectionStrategy, Component, computed, ElementRef, inject, input, signal, viewChild } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ButtonDirective } from '@openng/optimus-ui/button';
import { Dialog } from '@openng/optimus-ui/dialog';
import { ChevronDownIcon } from '@openng/optimus-ui/icons/chevrondown';
import { PencilIcon } from '@openng/optimus-ui/icons/pencil';
import { PlusIcon } from '@openng/optimus-ui/icons/plus';
import { UndoIcon } from '@openng/optimus-ui/icons/undo';
import { InputText } from '@openng/optimus-ui/inputtext';
import { Menu } from '@openng/optimus-ui/menu';
import { Select } from '@openng/optimus-ui/select';
import { Tab, TabList, TabPanel, TabPanels, Tabs } from '@openng/optimus-ui/tabs';
import type { MenuItem } from '@openng/optimus-ui/api';
import type { GanttBaselineRecord, GanttReadonly, GanttToolbarCommand, GanttToolbarCommandId, GanttView } from '@openng/optimus-ui/types/gantt';
import { GanttToolbarModel, type GanttExternalLinkPolicy } from './gantt-form-toolbar';
import { GanttTaskCreateDialogUI } from './gantt-ui-create-task';
import { GanttDatePickerUI, GanttEditorStylesUI } from './gantt-ui-shared';
import { GANTT_TOOLBAR_UI_CSS } from './gantt-ui-styles';

/** The tabs of the Plan tools dialog. */
type PlanTool = 'move-task' | 'set-progress' | 'reschedule' | 'baselines' | 'duplication-links';

const PLAN_TOOLS: readonly { id: PlanTool; label: string }[] = [
    { id: 'move-task', label: 'Move task' },
    { id: 'set-progress', label: 'Set progress' },
    { id: 'reschedule', label: 'Reschedule' },
    { id: 'baselines', label: 'Baselines' },
    { id: 'duplication-links', label: 'Duplication links' }
];

const COMMAND_LABEL: Readonly<Record<GanttToolbarCommand, string>> = {
    'insert-task': 'Insert task',
    'add-summary': 'Add summary',
    indent: 'Indent',
    outdent: 'Outdent',
    'duplicate-subtree': 'Duplicate subtree',
    'delete-subtree': 'Delete subtree',
    'copy-cells': 'Copy cells',
    'paste-cells': 'Paste cells',
    'link-tasks': 'Link tasks',
    'unlink-tasks': 'Unlink tasks'
};

const GROUP_LABEL = { outline: 'Outline', clipboard: 'Clipboard', links: 'Links' } as const;

/**
 * The copied toolbar: Undo and Redo, Add task, Edit selected, the plan view, and a More actions menu with the outline, clipboard, link and Plan tools commands. Project it into
 * `<p-gantt-toolbar>`. `commandIds` picks the controls to render; in a read-only root only the plan view and Copy cells remain. Left and Right Arrow, Home and End move between the controls.
 *
 * @group Components
 */
@Component({
    selector: 'gantt-toolbar-ui',
    standalone: true,
    imports: [FormsModule, ButtonDirective, Dialog, InputText, Menu, Select, Tab, TabList, TabPanel, TabPanels, Tabs, ChevronDownIcon, PencilIcon, PlusIcon, UndoIcon, GanttDatePickerUI, GanttTaskCreateDialogUI],
    template: `
        <div role="group" aria-label="Plan authoring" class="gantt-primeone-toolbar" (keydown)="onKeydown($event)" (focusin)="onFocusin($event)">
            @if (!readOnly() && (show('undo') || show('redo'))) {
                <div class="gantt-toolbar-history">
                    @if (show('undo')) {
                        <button pButton type="button" size="small" severity="secondary" [text]="true" data-command-id="undo" [attr.aria-label]="text().undo" [title]="text().undo" [disabled]="!canUndo()" [attr.tabindex]="tab('undo')" (click)="undo()">
                            <svg data-p-icon="undo" aria-hidden="true" class="gantt-toolbar-icon" width="20" height="20"></svg>
                        </button>
                    }
                    @if (show('redo')) {
                        <button pButton type="button" size="small" severity="secondary" [text]="true" data-command-id="redo" [attr.aria-label]="text().redo" [title]="text().redo" [disabled]="!canRedo()" [attr.tabindex]="tab('redo')" (click)="redo()">
                            <svg data-p-icon="undo" aria-hidden="true" class="gantt-toolbar-icon gantt-toolbar-icon-redo" width="20" height="20"></svg>
                        </button>
                    }
                </div>
            }
            @if (!readOnly() && show('add-task')) {
                <button
                    #addTask
                    pButton
                    type="button"
                    size="small"
                    severity="secondary"
                    [text]="true"
                    data-command-id="add-task"
                    aria-label="Add task"
                    aria-haspopup="dialog"
                    [disabled]="!enabled() || !createDialog()?.available"
                    [attr.tabindex]="tab('add-task')"
                    (click)="openCreate(addTask)"
                >
                    <svg data-p-icon="plus" aria-hidden="true" class="gantt-toolbar-icon" width="20" height="20"></svg>
                    <span class="gantt-toolbar-label">Add task</span>
                </button>
            }
            @if (!readOnly() && show('edit')) {
                <button pButton type="button" size="small" severity="secondary" [text]="true" data-command-id="edit" aria-label="Edit selected" [disabled]="!selected().length" [attr.tabindex]="tab('edit')" (click)="edit()">
                    <svg data-p-icon="pencil" aria-hidden="true" class="gantt-toolbar-icon" width="20" height="20"></svg>
                    <span class="gantt-toolbar-label">Edit</span>
                </button>
            }
            @if (show('view')) {
                <p-select
                    data-command-id="view"
                    size="small"
                    class="gantt-toolbar-view-select"
                    [options]="$any(viewOptions())"
                    optionLabel="label"
                    optionValue="value"
                    appendTo="body"
                    ariaLabel="Plan view"
                    [tabindex]="tab('view') === '0' ? 0 : -1"
                    [ngModel]="view()"
                    (ngModelChange)="setView($event)"
                />
            }
            @if (menuItems().length) {
                <button
                    pButton
                    type="button"
                    size="small"
                    severity="secondary"
                    [text]="true"
                    class="gantt-toolbar-more"
                    aria-label="More actions"
                    aria-haspopup="menu"
                    [attr.aria-expanded]="menuOpen()"
                    [attr.tabindex]="tab('more')"
                    (click)="toggleMenu($event, menu)"
                >
                    <span>More</span>
                    <svg data-p-icon="chevron-down" aria-hidden="true" class="gantt-toolbar-icon" width="20" height="20"></svg>
                </button>
                <p-menu #menu [popup]="true" appendTo="body" ariaLabel="More actions" [model]="menuItems()" (onHide)="menuOpen.set(false)" />
            }
        </div>
        <gantt-task-create-dialog-ui />
        <p-dialog [visible]="summaryOpen()" header="Add summary" [modal]="true" [draggable]="false" [resizable]="false" appendTo="body" (visibleChange)="$event ? null : closeSummary()">
            <form ngNoForm class="gantt-toolbar-tool-section" novalidate (submit)="submitSummary($event)">
                <label class="gantt-toolbar-tool-field gantt-editor-field-label">
                    Summary name
                    <input pInputText type="text" class="gantt-editor-control" name="summary" [ngModel]="summaryName()" (ngModelChange)="summaryName.set($event)" />
                </label>
                <div class="gantt-editor-actions">
                    <button pButton type="button" severity="secondary" [outlined]="true" (click)="closeSummary()">Cancel</button>
                    <button pButton type="submit" [disabled]="summaryName().trim() === ''">Add summary</button>
                </div>
            </form>
        </p-dialog>
        <p-dialog [visible]="toolsOpen()" header="Plan tools" [modal]="true" [draggable]="false" [resizable]="false" appendTo="body" (visibleChange)="$event ? null : closeTools()">
            <p-tabs class="gantt-toolbar-tabs" [value]="tool()" [lazy]="true" (valueChange)="tool.set($any($event))">
                <p-tablist>
                    @for (item of toolTabs(); track item.id) {
                        <p-tab class="gantt-toolbar-tab" [value]="item.id">{{ item.label }}</p-tab>
                    }
                </p-tablist>
                <p-tabpanels class="gantt-toolbar-tab-panels">
                    <p-tabpanel value="move-task">
                        <div class="gantt-toolbar-tool-section">
                            <label class="gantt-toolbar-tool-field gantt-editor-field-label">
                                New parent
                                <p-select [options]="$any(parentChoices())" optionLabel="name" optionValue="id" appendTo="body" ariaLabel="New parent" [ngModel]="parentId() ?? ''" (ngModelChange)="set('parent', $event ?? '')" />
                            </label>
                            <div class="gantt-editor-actions">
                                <button pButton type="button" [disabled]="!enabled() || !selected().length" (click)="run1(moveTo(parentId()))">Move task</button>
                            </div>
                        </div>
                    </p-tabpanel>
                    <p-tabpanel value="set-progress">
                        <div class="gantt-toolbar-tool-section">
                            <label class="gantt-toolbar-tool-field gantt-editor-field-label">
                                Progress (%)
                                <input pInputText type="text" inputmode="decimal" class="gantt-editor-control" [value]="progress()" (input)="set('progress', $any($event.target).value)" />
                            </label>
                            <div class="gantt-editor-actions">
                                <button pButton type="button" [disabled]="!enabled() || !selected().length" (click)="run1(bulkProgress())">Set progress</button>
                            </div>
                        </div>
                    </p-tabpanel>
                    <p-tabpanel value="reschedule">
                        <div class="gantt-toolbar-tool-section">
                            <div class="gantt-toolbar-tool-field gantt-editor-field-label">
                                <label [for]="uid + '-after'">Reschedule after ({{ zone() }})</label>
                                <gantt-date-picker-ui [inputId]="uid + '-after'" [label]="'Reschedule after (' + zone() + ')'" [value]="rescheduleAfter()" (valueChange)="set('rescheduleAfter', $event)" />
                            </div>
                            @for (choice of civilChoices('rescheduleAfter'); track choice.at) {
                                <button pButton type="button" severity="secondary" [outlined]="true" size="small" [attr.aria-pressed]="choice.selected" (click)="chooseCivil('rescheduleAfter', choice.choice)">
                                    {{ choice.at }}
                                </button>
                            }
                            <div class="gantt-editor-actions">
                                <button pButton type="button" [disabled]="!enabled() || !selected().length" (click)="run1(reschedule())">Reschedule remaining work</button>
                            </div>
                        </div>
                    </p-tabpanel>
                    <p-tabpanel value="baselines">
                        <div class="gantt-toolbar-tool-section">
                            <label class="gantt-toolbar-tool-field gantt-editor-field-label">
                                Baseline name
                                <input pInputText type="text" class="gantt-editor-control" [value]="baselineName()" (input)="set('baselineName', $any($event.target).value)" />
                            </label>
                            <div class="gantt-editor-actions">
                                <button pButton type="button" [disabled]="!enabled() || baselineName().trim() === ''" (click)="run1(captureBaseline(baselineName()))">Capture baseline</button>
                            </div>
                            @if (baselineOptions().length) {
                                <label class="gantt-toolbar-tool-field gantt-editor-field-label">
                                    Baseline
                                    <p-select [options]="$any(baselineOptions())" optionLabel="name" optionValue="id" appendTo="body" ariaLabel="Baseline" [ngModel]="baselineId()" (ngModelChange)="set('baselineId', $event ?? '')" />
                                </label>
                                <div class="gantt-editor-actions">
                                    <button pButton type="button" severity="secondary" [outlined]="true" [disabled]="!enabled() || !chosenBaseline()" (click)="replace()">Replace baseline</button>
                                </div>
                            }
                        </div>
                    </p-tabpanel>
                    <p-tabpanel value="duplication-links">
                        <div class="gantt-toolbar-tool-section">
                            <label class="gantt-toolbar-tool-field gantt-editor-field-label">
                                Links to tasks outside the copy
                                <p-select [options]="$any(policies)" optionLabel="label" optionValue="value" appendTo="body" ariaLabel="External links" [ngModel]="externalLinks()" (ngModelChange)="setExternalLinks($event)" />
                            </label>
                            @if (externalLinks() === 'map') {
                                @for (task of externalTasks(); track task.id) {
                                    <label class="gantt-toolbar-tool-field gantt-editor-field-label">
                                        {{ task.name }}
                                        <p-select
                                            [options]="$any(taskOptions())"
                                            optionLabel="name"
                                            optionValue="id"
                                            appendTo="body"
                                            [ariaLabel]="'Map ' + task.name"
                                            [ngModel]="mappedTo(task.projectId, task.id)"
                                            (ngModelChange)="map(task.projectId, task.id, $event)"
                                        />
                                    </label>
                                }
                            }
                            <div class="gantt-editor-actions">
                                <button pButton type="button" [disabled]="!enabled() || !selected().length" (click)="run1(duplicate())">Duplicate subtree</button>
                            </div>
                        </div>
                    </p-tabpanel>
                </p-tabpanels>
            </p-tabs>
            @if (messages().length) {
                <div class="gantt-toolbar-dialog-feedback gantt-toolbar-feedback-active" tabindex="-1" role="alert">
                    <ul class="gantt-toolbar-message-list">
                        @for (message of messages(); track $index) {
                            <li>{{ message }}</li>
                        }
                    </ul>
                </div>
            }
        </p-dialog>
        <div class="gantt-toolbar-feedback" [class.gantt-toolbar-feedback-active]="messages().length > 0 && !toolsOpen()">
            <div class="gantt-toolbar-feedback-messages">
                <div role="status">{{ copyStatus() === 'copied' ? 'Copied' : '' }}</div>
                <div aria-live="assertive" aria-atomic="true">
                    @if (!toolsOpen() && messages().length) {
                        <ul class="gantt-toolbar-message-list">
                            @for (message of messages(); track $index) {
                                <li>{{ message }}</li>
                            }
                        </ul>
                    }
                </div>
            </div>
        </div>
    `,
    styles: [GANTT_TOOLBAR_UI_CSS],
    changeDetection: ChangeDetectionStrategy.OnPush,
    host: { class: 'gantt-primeone-toolbar-host' }
})
export class GanttToolbarUI extends GanttToolbarModel {
    /**
     * The controls to render. Omitted, the toolbar renders every control.
     * @group Props
     */
    readonly commandIds = input<readonly GanttToolbarCommandId[] | undefined>(undefined);

    private readonly hostElement = inject<ElementRef<HTMLElement>>(ElementRef);
    protected readonly createDialog = viewChild(GanttTaskCreateDialogUI);

    protected readonly uid = `gantt-toolbar-${this.errorId}`;
    protected readonly menuOpen = signal(false);
    protected readonly summaryOpen = signal(false);
    protected readonly summaryName = signal('');
    protected readonly toolsOpen = signal(false);
    protected readonly tool = signal<PlanTool>('move-task');
    private readonly rovingState = signal<string | null>(null);
    protected readonly policies: readonly { label: string; value: GanttExternalLinkPolicy }[] = [
        { label: 'Reject the copy', value: 'reject' },
        { label: 'Leave the link out', value: 'omit' },
        { label: 'Map to another task', value: 'map' }
    ];

    protected readonly view = this.context.view;
    protected readonly canUndo = computed(() => this.context.snapshot().canUndo && this.enabled());
    protected readonly canRedo = computed(() => this.context.snapshot().canRedo && this.enabled());

    protected readonly viewOptions = computed<readonly { label: string; value: GanttView }[]>(() => {
        const text = this.text();
        return [
            { label: text.tasks, value: 'tasks' },
            { label: text.resources, value: 'resources' },
            { label: text.assignments, value: 'assignments' }
        ];
    });

    protected readonly parentChoices = computed(() => [{ id: '', name: 'Project root' }, ...this.parentOptions()]);

    protected readonly chosenBaseline = computed<GanttReadonly<GanttBaselineRecord> | undefined>(() => this.context.snapshot().model.baselines.find(({ id }) => id === this.baselineId()));

    private readonly commandState = computed(() => new Map(this.commands().map((item) => [item.id, item.disabled])));

    /** The More actions menu: the available commands by group, then the Plan tools. */
    protected readonly menuItems = computed<MenuItem[]>(() => {
        const state = this.commandState();
        const readOnly = this.readOnly();
        const groups: MenuItem[] = [];
        for (const group of ['outline', 'clipboard', 'links'] as const) {
            const items: MenuItem[] = [];
            for (const item of this.commands()) {
                if (item.group !== group || !this.show(item.id)) continue;
                items.push({
                    label: COMMAND_LABEL[item.id],
                    disabled: state.get(item.id) ?? true,
                    command: (event) => this.runCommand(item.id, event.originalEvent as MouseEvent)
                });
            }
            if (items.length) groups.push({ label: GROUP_LABEL[group], items });
        }
        const tools = readOnly ? [] : this.toolTabs();
        if (tools.length) {
            groups.push({
                label: 'Plan tools',
                items: tools.map((item) => ({ label: item.label, disabled: !this.enabled(), command: () => this.openTools(item.id) }))
            });
        }
        return groups;
    });

    protected readonly toolTabs = computed(() => PLAN_TOOLS.filter((item) => this.show(item.id)));

    /** Whether the toolbar renders a control: `commandIds` lists it, or lists nothing. */
    protected show(id: string): boolean {
        const ids = this.commandIds();
        return ids === undefined || (ids as readonly string[]).includes(id);
    }

    /** The controls in tab order. */
    private controls(): readonly string[] {
        const out: string[] = [];
        const readOnly = this.readOnly();
        if (!readOnly && this.show('undo') && this.canUndo()) out.push('undo');
        if (!readOnly && this.show('redo') && this.canRedo()) out.push('redo');
        if (!readOnly && this.show('add-task')) out.push('add-task');
        if (!readOnly && this.show('edit') && this.selected().length) out.push('edit');
        if (this.show('view')) out.push('view');
        if (this.menuItems().length) out.push('more');
        return out;
    }

    /** The roving tabindex: the last control that had focus, else the first enabled one. */
    protected tab(id: string): '0' | '-1' {
        const controls = this.controls();
        const active = this.rovingState();
        const current = active !== null && controls.includes(active) ? active : controls[0];
        return current === id ? '0' : '-1';
    }

    protected onFocusin(event: FocusEvent): void {
        const id = this.controlOf(event.target as HTMLElement | null);
        if (id) this.rovingState.set(id);
    }

    private controlOf(element: HTMLElement | null): string | null {
        if (!element) return null;
        if (element.closest('.gantt-toolbar-more')) return 'more';
        return element.closest<HTMLElement>('[data-command-id]')?.dataset['commandId'] ?? null;
    }

    protected onKeydown(event: KeyboardEvent): void {
        if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
        const key = event.key;
        if (key !== 'ArrowLeft' && key !== 'ArrowRight' && key !== 'Home' && key !== 'End') return;
        const target = event.target as HTMLElement;
        if (/^(INPUT|TEXTAREA)$/.test(target.tagName)) return;
        const controls = this.controls();
        const at = controls.indexOf(this.controlOf(target) ?? '');
        if (at < 0 || controls.length < 2) return;
        const rtl = this.root.direction() === 'rtl';
        const step = key === 'ArrowRight' ? (rtl ? -1 : 1) : key === 'ArrowLeft' ? (rtl ? 1 : -1) : 0;
        const next = key === 'Home' ? 0 : key === 'End' ? controls.length - 1 : (at + step + controls.length) % controls.length;
        event.preventDefault();
        this.focusControl(controls[next]!);
    }

    private focusControl(id: string): void {
        this.rovingState.set(id);
        const host = this.hostElement.nativeElement;
        const element =
            id === 'more' ? host.querySelector<HTMLElement>('.gantt-toolbar-more') : id === 'view' ? host.querySelector<HTMLElement>('[data-command-id="view"] [role="combobox"]') : host.querySelector<HTMLElement>(`[data-command-id="${id}"]`);
        element?.focus();
    }

    protected undo(): void {
        void this.context.actions.undo();
    }

    protected redo(): void {
        void this.context.actions.redo();
    }

    protected setView(view: GanttView): void {
        if (view && view !== this.view()) this.context.actions.setView(view);
    }

    protected openCreate(button: HTMLButtonElement): void {
        this.createDialog()?.open(button);
    }

    protected toggleMenu(event: Event, menu: Menu): void {
        menu.toggle(event);
        this.menuOpen.update((open) => !open);
    }

    private runCommand(id: GanttToolbarCommand, event: MouseEvent | undefined): void {
        if (id === 'add-summary') {
            this.summaryName.set('');
            this.summaryOpen.set(true);
            return;
        }
        void this.run(id, { jsEvent: event });
    }

    protected submitSummary(event: Event): void {
        event.preventDefault();
        const name = this.summaryName();
        void this.run('add-summary', { summaryName: name }).then((result) => {
            if (result && (result.status === 'committed' || result.status === 'noop')) this.summaryOpen.set(false);
        });
    }

    protected closeSummary(): void {
        this.summaryOpen.set(false);
    }

    private openTools(id: PlanTool): void {
        this.tool.set(id);
        this.toolsOpen.set(true);
    }

    protected closeTools(): void {
        this.toolsOpen.set(false);
    }

    protected mappedTo(projectId: string, taskId: string): string {
        return this.externalMap().find((entry) => entry.from.projectId === projectId && entry.from.taskId === taskId)?.to.taskId ?? '';
    }

    protected map(projectId: string, taskId: string, to: string | null): void {
        const target = this.taskOptions().find(({ id }) => id === to);
        const project = this.project();
        if (target && project) this.mapExternal({ projectId, taskId }, { projectId: project.id, taskId: target.id });
    }

    protected replace(): void {
        const record = this.chosenBaseline();
        if (record) void this.replaceBaseline(record);
    }

    /** Runs a tool action; the dialog stays open on a failure, so its messages show. */
    protected run1(promise: Promise<unknown>): void {
        void promise;
    }
}
