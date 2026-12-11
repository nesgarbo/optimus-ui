import { Directive, signal, viewChild } from '@angular/core';
import { GanttRoot, injectGanttStore, type GanttDiagnostic, type GanttResourceInteractionEvent, type GanttResourceRef, type GanttTaskRef } from '@openng/optimus-ui/gantt';
import { shiftModel } from '@/doc/gantt/shared/shift-model';
import type { GanttDemoDialog } from '@/doc/gantt/shared/GanttDemoDialog';

/** The opening tag of the shift plan's root. Pair it with `shiftPlanBody`, which closes it. */
export const shiftPlanRoot = `<p-gantt-root scenarioLayout #layout="scenarioLayout" [store]="store" projectId="delivery" [(selection)]="selection" style="height: auto" (operationError)="diagnostics.set($event)" (resourceClick)="editResource($event, resources)" [showDefaultDiagnostics]="false">`;

/** The workspace, resource panel, task editor dialog and status of the shift plan, and the closing root tag. */
export const shiftPlanBody = `
        <p-gantt-workspace style="max-height: 22rem; flex: none"><p-gantt-grid /><p-gantt-timeline [scale]="layout.scale()" [cellWidth]="80" /></p-gantt-workspace>
        <p-gantt-resource-panel style="max-height: 24rem; flex: none" />
        <gantt-demo-editor-dialog #taskDialog>
            <p-gantt-editor>
                <ng-container *pGanttEditorDef="let editor">
                    <ng-template [ganttDemoEditorSession]="editor" (opened)="taskDialog.open($event)" (closed)="taskDialog.close($event)">
                        <gantt-task-editor-ui />
                    </ng-template>
                </ng-container>
            </p-gantt-editor>
        </gantt-demo-editor-dialog>
        <gantt-demo-status>{{ message() }} @if (selection().length) { · {{ selection().length }} tasks selected }<p-gantt-diagnostics /></gantt-demo-status>
    </p-gantt-root>`;

/** The controls and the plan of the shift calendar demos. */
export const shiftCalendarTemplate = `
        <gantt-demo-controls label="Shift calendar and load">
            <gantt-demo-scale [(scale)]="layout.scale" />
            <gantt-demo-dialog #resources label="Manage resources" [fixedSize]="true">
                <ng-template #dialogContent>
                    <p-gantt-root class="flex-1" projectId="delivery" [store]="store" [showDefaultDiagnostics]="false">
                        <gantt-resource-editor-ui [resource]="resource()" />
                    </p-gantt-root>
                </ng-template>
            </gantt-demo-dialog>
            <gantt-demo-disclosure label="Resource load">
                <ng-template #panelContent>
                    <div class="grid w-[28rem] max-w-full min-w-0 gap-3">
                        <p-selectbutton class="max-w-full flex-wrap" ariaLabel="Load interval" [options]="['day', 'week', 'month']" [allowEmpty]="false" [ngModel]="bucket()" (ngModelChange)="bucket.set($event)" />
                        <p-gantt-root projectId="delivery" [store]="store" [(selection)]="selection" [showDefaultDiagnostics]="false">
                            <p-gantt-histogram zone="Europe/Berlin" [range]="range" [bucket]="bucket()" />
                        </p-gantt-root>
                    </div>
                </ng-template>
            </gantt-demo-disclosure>
            <gantt-demo-disclosure label="Calendar actions">
                <div class="flex flex-wrap gap-2">
                    <button pButton severity="secondary" type="button" [text]="true" (click)="closeCalendar()">Close working calendar</button>
                    <button pButton severity="secondary" type="button" [text]="true" (click)="restoreCalendar()">Restore calendar</button>
                    <button pButton severity="secondary" type="button" [text]="true" (click)="protectActuals()">Try ordinary actuals overwrite</button>
                </div>
            </gantt-demo-disclosure>
        </gantt-demo-controls>
        ${shiftPlanRoot}
            <p-gantt-toolbar>
                <gantt-demo-plan-toolbar>
                    <gantt-toolbar-ui [commandIds]="['undo', 'redo', 'add-task', 'edit', 'view']" />
                    <gantt-demo-disclosure label="Diagnostics">
                        <ng-template #panelContent><gantt-conflict-ui [diagnostics]="diagnostics()" /><p-gantt-diagnostics /></ng-template>
                    </gantt-demo-disclosure>
                </gantt-demo-plan-toolbar>
            </p-gantt-toolbar>
        ${shiftPlanBody}
    `;

/** The overnight maintenance plan behind the shift demos: Berlin and New York calendars, a holiday, a crew absence, protected actuals and an overbooked shift. */
@Directive()
export class ShiftCalendarPlan {
    readonly store = injectGanttStore(shiftModel, { calculation: { kind: 'project', projectId: 'delivery' } });
    readonly root = viewChild.required(GanttRoot);
    readonly bucket = signal<'day' | 'week' | 'month'>('day');
    readonly loadIntervals: { label: string; value: 'day' | 'week' | 'month' }[] = [
        { label: 'Day', value: 'day' },
        { label: 'Week', value: 'week' },
        { label: 'Month', value: 'month' }
    ];
    readonly selection = signal<readonly GanttTaskRef[]>([]);
    readonly range = { start: '2026-10-23T00:00:00Z', end: '2026-10-30T00:00:00Z' };
    readonly resource = signal<GanttResourceRef>({ scope: 'document', resourceId: 'crew' });
    readonly diagnostics = signal<readonly GanttDiagnostic[]>([]);
    readonly message = signal('Inspect the intraday overload and the nine elapsed hours across the repeated Berlin hour.');

    editResource(event: GanttResourceInteractionEvent, resources: GanttDemoDialog): void {
        const { id, scope } = event.resource;

        this.resource.set(scope.kind === 'document' ? { scope: 'document', resourceId: id } : { scope: 'project', projectId: scope.projectId, resourceId: id });
        resources.open(event.el);
    }

    async closeCalendar(): Promise<void> {
        const calendar = shiftModel.calendars.find(({ id }) => id === 'night');
        const result = await this.root()
            .getActions()
            .execute([{ kind: 'put', collection: 'calendars', record: { ...calendar!, week: [], overrides: [] } }]);

        this.diagnostics.set(result.diagnostics);
        this.message.set(result.status === 'rejected' ? 'The infeasible calendar was rejected. The previous accepted dates and protected actuals remain available.' : result.status);
    }

    async restoreCalendar(): Promise<void> {
        const result = await this.root()
            .getActions()
            .execute([{ kind: 'put', collection: 'calendars', record: shiftModel.calendars.find(({ id }) => id === 'night')! }]);

        this.diagnostics.set(result.diagnostics);
        this.message.set(result.status === 'noop' ? 'The accepted working calendar is already intact.' : result.status);
    }

    async protectActuals(): Promise<void> {
        const task = this.store.getSnapshot().model.tasks.find(({ id }) => id === 'recorded')!;
        const result = await this.root()
            .getActions()
            .execute([{ kind: 'put', collection: 'tasks', record: { ...task, actuals: { ...task.actuals, segments: [] } } }]);

        this.diagnostics.set(result.diagnostics);
        this.message.set(result.status === 'rejected' ? 'Protected history rejected an ordinary overwrite. Use the explicit actuals correction workflow with a reason.' : result.status);
    }
}
