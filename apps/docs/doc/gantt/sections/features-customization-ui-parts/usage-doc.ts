import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';
import { Code } from '@/domain/code';

@Component({
    selector: 'gantt-features-customization-ui-parts-usage-doc',
    standalone: true,
    imports: [AppDocSectionText, AppCode],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-code [code]="code1" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p>Add both modules to the Angular component that owns the plan. Place copied widgets inside the matching runtime parts so the widgets receive the current plan or draft.</p>
        </app-docsectiontext>
        <app-code [code]="code2" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p>The root and Store own the accepted plan, scheduling, selection, and history. The copied widgets are Angular source in your application. Edit them to change controls and layout while continuing to use the runtime's actions.</p>
        </app-docsectiontext>
    `
})
export class GanttFeaturesCustomizationUiPartsUsageDoc {
    readonly code1: Code = {
        typescript: `import { GanttModule } from '@openng/optimus-ui/gantt';
import { GanttUIModule } from '@openng/optimus-ui/gantt';`
    };
    readonly code2: Code = {
        html: `<p-gantt-root [value]="model" projectId="release">
    <p-gantt-toolbar>
        <gantt-toolbar-ui />
    </p-gantt-toolbar>
    <p-gantt-workspace style="height: 24rem">
        <p-gantt-grid />
        <p-gantt-timeline />
    </p-gantt-workspace>
    <p-gantt-editor>
        <ng-template pGanttEditorDef>
            <gantt-task-editor-ui />
        </ng-template>
    </p-gantt-editor>
</p-gantt-root>`
    };
}
