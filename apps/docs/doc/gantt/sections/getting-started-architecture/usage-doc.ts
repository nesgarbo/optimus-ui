import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';
import { Code } from '@/domain/code';

@Component({
    selector: 'gantt-getting-started-architecture-usage-doc',
    standalone: true,
    imports: [AppDocSectionText, AppCode, RouterLink],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-code [code]="code1" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-code [code]="code2" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p>This template shows where each part belongs. Replace <i>model</i> with a stable <i>GanttModel</i> reference and <i>release</i> with a project ID in that model. The cell definition matches the Grid column with ID <i>name</i>.</p>
            <p>
                The root creates a Store for the plan and its history. The Workspace aligns the Grid and Timeline, and the root keeps track of selection and the active editor. Keep the parts your page uses.
                <a [routerLink]="'/gantt/getting-started/architecture'" fragment="first-gantt-plan" class="doc-link">First Gantt Plan</a> shows a complete component. <a [routerLink]="'/gantt/getting-started/setup'" class="doc-link">Setup</a> covers
                installation, styles, and UI parts.
            </p>
        </app-docsectiontext>
    `
})
export class GanttGettingStartedArchitectureUsageDoc {
    readonly code1: Code = { typescript: `import { GanttModule } from '@openng/optimus-ui/gantt';` };
    readonly code2: Code = {
        html: `<p-gantt-root [value]="model" projectId="release">
    <p-gantt-toolbar />
    <strong *pGanttCellDef="'name'; let cell">{{ cell.task.name }}</strong>
    <p-gantt-workspace style="height: 32rem">
        <p-gantt-grid />
        <p-gantt-timeline scale="day" />
    </p-gantt-workspace>
    <p-gantt-editor />
    <p-gantt-diagnostics />
</p-gantt-root>`
    };
}
