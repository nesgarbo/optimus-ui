import { NgTemplateOutlet } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, ElementRef, inject, Injector, input } from '@angular/core';
import type { GanttAssignmentRecord, GanttDiagnostic, GanttLoadResult, GanttReadonly, GanttResourceContext, GanttResourceRecord, GanttResourceTemplateContext, GanttTaskRef, GanttView } from '@openng/optimus-ui/types/gantt';
import { GANTT_RESOURCE_CONTEXT, GANTT_ROOT, type GanttDefinition } from './gantt-context';
import { activeProjectOf, assignmentsOf, queryLoad, resourceInProject, resourceOf, resourceRefOf, uniqueTasks } from './gantt-resource-shared';
import { taskKey } from './gantt-rows';

/** One task line of a resource: an assignment (assignments view) or a task (resources view). */
interface PanelItem {
    readonly key: string;
    readonly ref: GanttTaskRef;
    readonly name: string;
    readonly pressed: boolean;
    /** The assignment id and its units: written only in the assignments view. */
    readonly assignment: GanttReadonly<GanttAssignmentRecord> | null;
    readonly units: string;
}

/** One resource of the panel with its lines and its custom content. */
interface PanelGroup {
    readonly key: string;
    readonly resource: GanttReadonly<GanttResourceRecord>;
    readonly items: readonly PanelItem[];
    readonly tasks: readonly GanttTaskRef[];
    readonly def: GanttDefinition | null;
    readonly templateContext: GanttResourceTemplateContext | null;
    readonly injector: Injector | null;
}

interface ResourceBox {
    readonly context: GanttResourceContext;
    readonly injector: Injector;
}

/**
 * The accepted assignments grouped by resource, with the task selection shared with the plan. It follows the `view` of the root (`resources` or `assignments`; it is hidden in
 * `tasks`) unless `mode` says otherwise. A `pGanttResourceDef` inside it adds content next to each resource name.
 *
 * @group Components
 */
@Component({
    selector: 'p-gantt-resource-panel',
    standalone: true,
    imports: [NgTemplateOutlet],
    template: `
        <section [attr.aria-label]="text().resources">
            <h3 [class]="cls().title">{{ text().resources }}</h3>
            @if (!groups().length) {
                <p [class]="cls().empty">{{ text().noResources }}</p>
            }
            @for (group of groups(); track group.key) {
                <section [class]="cls().group">
                    <header [class]="cls().heading">
                        <h4>
                            <button type="button" [class]="cls().name" (click)="activateResource(group, $event)"><span aria-hidden="true" [class]="cls().marker"></span>{{ group.resource.name }}</button>
                        </h4>
                        @if (group.def && group.templateContext) {
                            <ng-container *ngTemplateOutlet="group.def.template; context: group.templateContext; injector: group.injector" />
                        }
                    </header>
                    @if (group.items.length) {
                        <ul [class]="cls().tasks">
                            @for (item of group.items; track item.key) {
                                <li>
                                    <button type="button" [class]="cls().task" [attr.aria-pressed]="item.pressed" (click)="activateTask(group, item, $event)">
                                        <span>{{ item.name }}</span>
                                        @if (item.assignment) {
                                            <span [class]="cls().meta">
                                                <span>{{ item.assignment.id }}</span>
                                                <span>{{ item.units }}</span>
                                            </span>
                                        }
                                    </button>
                                </li>
                            }
                        </ul>
                    } @else {
                        <p [class]="cls().empty">{{ text().noAssignments }}</p>
                    }
                </section>
            }
            <div role="status" [attr.aria-label]="text().resourceDiagnostics">
                @if (diagnostics().length) {
                    <div [class]="cls().diagnostics">
                        <h4>{{ text().calculationDiagnostics }}</h4>
                        <ul>
                            @for (item of diagnostics(); track $index) {
                                <li>{{ message(item) }}</li>
                            }
                        </ul>
                    </div>
                }
            </div>
        </section>
    `,
    changeDetection: ChangeDetectionStrategy.OnPush,
    host: { '[class]': 'cls().panel', '[hidden]': 'hidden()' }
})
export class GanttResourcePanel {
    /**
     * Resources or individual assignment rows. Omitted, the panel follows the `view` of the root.
     * @group Props
     */
    readonly mode = input<'resources' | 'assignments' | undefined>(undefined);

    private readonly gantt = inject(GANTT_ROOT);
    private readonly injector = inject(Injector);
    private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
    private readonly boxes = new Map<string, ResourceBox>();

    /** Mounted panel element. */
    get root(): HTMLElement | null {
        return this.host.nativeElement ?? null;
    }

    protected readonly text = this.gantt.context.text;

    protected readonly cls = computed(() => {
        const cx = (key: string) => this.gantt.cx(key);
        return {
            diagnostics: cx('loadDiagnostics'),
            empty: cx('resourceEmpty'),
            group: cx('resourceGroup'),
            heading: cx('resourceHeading'),
            marker: cx('resourceMarker'),
            meta: cx('assignmentMeta'),
            name: cx('resourceName'),
            panel: cx('resourcePanel'),
            task: cx('resourceTask'),
            tasks: cx('resourceTasks'),
            title: cx('resourceTitle')
        };
    });

    /** The view the panel shows: the `mode` input, else the root view (`tasks` hides the panel). */
    protected readonly view = computed<GanttView>(() => this.mode() ?? this.gantt.context.view());
    protected readonly hidden = computed(() => this.view() === 'tasks');
    private readonly assignmentsView = computed(() => this.view() === 'assignments');

    private readonly hasDefs = computed(() => this.gantt.defs.list('resource')().length > 0);

    /** The load the custom content reads: the whole accepted report over the project horizon, by day, in the display zone. Only prepared when some content asks for it. */
    private readonly loadResult = computed(() => {
        if (!this.hasDefs()) return null;
        const context = this.gantt.context;
        const snapshot = context.snapshot();
        const project = activeProjectOf(snapshot, this.gantt.projectId());
        if (!project) return null;
        return queryLoad(snapshot, { bucket: 'day', range: project.settings.horizon, zone: context.displayZone() });
    });

    private readonly load = computed<GanttReadonly<GanttLoadResult>>(() => {
        const result = this.loadResult();
        if (result?.ok) return result.value as GanttReadonly<GanttLoadResult>;
        return { bucket: 'day', buckets: [], context: undefined as never, diagnostics: result?.diagnostics ?? [], status: 'partial', zone: this.gantt.context.displayZone() };
    });

    /** The diagnostics of the load: nothing while the schedule is still being calculated. */
    protected readonly diagnostics = computed<readonly GanttReadonly<GanttDiagnostic>[]>(() => {
        const result = this.loadResult();
        if (!result) return [];
        if (result.ok === false) return result.reason === 'stale' ? [] : result.diagnostics;
        return result.value.status === 'complete' ? [] : result.value.diagnostics;
    });

    protected readonly groups = computed<readonly PanelGroup[]>(() => {
        const context = this.gantt.context;
        const model = context.snapshot().model;
        const projectId = this.gantt.projectId();
        const selected = new Set(context.selection().map(taskKey));
        const assignmentsView = this.assignmentsView();
        const loaded = this.loadResult()?.ok === true;
        const tasks = new Map(model.tasks.filter((task) => task.projectId === projectId).map((task) => [task.id, task]));
        return model.resources
            .filter((resource) => resourceInProject(resource, projectId))
            .map((resource): PanelGroup => {
                const ref = resourceRefOf(resource);
                const owned = assignmentsOf(model, ref, projectId);
                const lines = assignmentsView ? owned : owned.filter((assignment, index) => owned.findIndex(({ task }) => task.taskId === assignment.task.taskId) === index);
                const items = lines.map((assignment): PanelItem => {
                    const task = { projectId: assignment.task.projectId, taskId: assignment.task.taskId };
                    return {
                        assignment: assignmentsView ? assignment : null,
                        key: assignmentsView ? assignment.id : task.taskId,
                        name: tasks.get(task.taskId)?.name ?? task.taskId,
                        pressed: selected.has(taskKey(task)),
                        ref: task,
                        units: this.unitsText(assignment)
                    };
                });
                const key = `${ref.scope}:${ref.scope === 'project' ? ref.projectId : ''}:${ref.resourceId}`;
                const def = loaded ? this.gantt.defs.resolve('resource', resource.kind) : null;
                const box = def ? this.boxFor(key, resource) : null;
                return {
                    def,
                    injector: box?.injector ?? null,
                    items,
                    key,
                    resource,
                    tasks: uniqueTasks(owned),
                    templateContext: def && box ? this.templateContext(box, resource) : null
                };
            });
    });

    protected message(item: GanttReadonly<GanttDiagnostic>): string {
        try {
            return this.text().formatDiagnostic(item as GanttDiagnostic);
        } catch {
            return item.message;
        }
    }

    /** A resource name selects the tasks assigned to the resource and tells the host. */
    protected activateResource(group: PanelGroup, event: MouseEvent): void {
        this.select(group.tasks);
        this.gantt.emitResourceClick({ el: event.currentTarget instanceof HTMLElement ? event.currentTarget : null, jsEvent: event, resource: group.resource, view: this.view() });
    }

    /** A task line selects its task in the plan and tells the host which resource it was under. */
    protected activateTask(group: PanelGroup, item: PanelItem, event: MouseEvent): void {
        this.select([item.ref]);
        this.gantt.emitResourceClick({ el: event.currentTarget instanceof HTMLElement ? event.currentTarget : null, jsEvent: event, resource: group.resource, view: this.view() });
    }

    private select(tasks: readonly GanttTaskRef[]): void {
        const result = this.gantt.context.actions.select(tasks);
        if (!result.ok) this.gantt.report(result.diagnostics);
    }

    private unitsText(assignment: GanttReadonly<GanttAssignmentRecord>): string {
        const text = this.text();
        if (assignment.kind === 'material' && assignment.material) return text.formatQuantityWithUnit(assignment.material.quantity, assignment.material.unit);
        return assignment.units === undefined ? '' : text.formatAssignmentUnits(assignment.units);
    }

    /** The context (and its injector) a resource's content gets: one per resource, kept while the panel lives. */
    private boxFor(key: string, resource: GanttReadonly<GanttResourceRecord>): ResourceBox {
        let box = this.boxes.get(key);
        if (!box) {
            const ref = resourceRefOf(resource);
            const context: GanttResourceContext = {
                actions: this.gantt.context.actions,
                load: this.load,
                resource: computed(() => resourceOf(this.gantt.context.snapshot().model, ref) ?? resource)
            };
            box = { context, injector: Injector.create({ parent: this.injector, providers: [{ provide: GANTT_RESOURCE_CONTEXT, useValue: context }] }) };
            this.boxes.set(key, box);
        }
        return box;
    }

    private templateContext(box: ResourceBox, resource: GanttReadonly<GanttResourceRecord>): GanttResourceTemplateContext {
        const load = this.load();
        const payload = { actions: box.context.actions, load, resource };
        return { $implicit: payload as never, actions: box.context.actions, context: payload as never, load, resource } as GanttResourceTemplateContext;
    }
}
