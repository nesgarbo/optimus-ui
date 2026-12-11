import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';
import { Code } from '@/domain/code';

@Component({
    selector: 'gantt-features-performance-worker-bundle-a-worker-for-a-store-you-own-doc',
    standalone: true,
    imports: [AppDocSectionText, AppCode, RouterLink],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>Install Angular Gantt. The <a [routerLink]="'/gantt/getting-started/setup'" class="doc-link">Gantt setup guide</a> covers the license and styles.</p>
        </app-docsectiontext>
        <app-code [code]="code1" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p>Create <i>gantt.worker.ts</i> beside the file that constructs the Worker. Include it in your application's Worker compilation.</p>
        </app-docsectiontext>
        <app-code [code]="code2" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p>
                In <i>worker-plan.ts</i>, use a literal relative URL so Angular CLI can find the Worker. Call <i>openWorkerPlan</i> in browser-only code, such as <i>afterNextRender</i> or a browser event handler. Pass an existing Gantt model and its
                project ID.
            </p>
        </app-docsectiontext>
        <app-code [code]="code3" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p>
                On success, bind the returned Store to <i>[store]</i>. For example, the following template uses <i>store</i> and <i>projectId</i> from the application component. Include <i>GanttModule</i> from
                <i>&#64;primeui/angular-gantt/module</i> in that component's imports.
            </p>
        </app-docsectiontext>
        <app-code [code]="code4" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p>
                Handle Worker construction errors in the application. Read the non-OK Store creation result for invalid plan diagnostics and await <i>initialCalculation</i> for calculation results, including Worker load failures. Read accepted data
                from the Store snapshot and use the root's <i>ready</i> event for a ready plan. A supplied Store's Worker policy belongs to the application.
            </p>
        </app-docsectiontext>
    `
})
export class GanttFeaturesPerformanceWorkerBundleAWorkerForAStoreYouOwnDoc {
    readonly code1: Code = { command: `npm install @openng/optimus-ui` };
    readonly code2: Code = {
        typescript: `import { installGanttWorkerRuntime } from '@openng/optimus-ui/gantt';

installGanttWorkerRuntime();`
    };
    readonly code3: Code = {
        typescript: `import { createGanttStore, type GanttId, type GanttModel, type GanttReadonly } from '@openng/optimus-ui/gantt';
import { createGanttWorkerExecutor } from '@openng/optimus-ui/gantt';

export function openWorkerPlan(model: GanttReadonly<GanttModel>, projectId: GanttId) {
    const worker = new Worker(new URL('./gantt.worker', import.meta.url), { type: 'module' });
    const executor = createGanttWorkerExecutor({ worker });
    const result = createGanttStore(model, {
        calculation: { kind: 'project', projectId },
        executor
    });

    if (!result.ok) {
        executor.dispose();
        worker.terminate();
        return result;
    }

    const store = result.value;

    return {
        ok: true as const,
        store,
        initialCalculation: store.calculate({}),
        dispose() {
            store.dispose();
            executor.dispose();
            worker.terminate();
        }
    };
}`
    };
    readonly code4: Code = {
        html: `<p-gantt-root [store]="store" [projectId]="projectId">
    <p-gantt-workspace>
        <p-gantt-grid />
        <p-gantt-timeline />
    </p-gantt-workspace>
</p-gantt-root>`
    };
}
