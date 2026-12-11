import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';
import { Code } from '@/domain/code';

@Component({
    selector: 'gantt-features-customization-ui-parts-task-editor-tabs-doc',
    standalone: true,
    imports: [AppDocSectionText, AppCode],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>
                The task editor shows <strong>Dependencies</strong> and <strong>Calendar</strong> by default in both presets. Set <i>[showDependencies]="false"</i> or <i>[showCalendar]="false"</i> on <i>gantt-task-editor-ui</i> to hide the
                corresponding tab. Use the <i>ganttDependencyNote</i> attribute to project content beneath the dependency editor.
            </p>
        </app-docsectiontext>
        <app-code [code]="code1" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p>Dependency changes apply immediately. Use <strong>Save task</strong> to submit the task draft from General, Advanced scheduling, or Dependencies. Use <strong>Save calendar</strong> in the Calendar tab to save calendar changes.</p>
            <p>
                <i>GanttCalendarEditorUI</i> has an <i>embedded</i> input that defaults to <i>false</i>. The task editor passes <i>true</i> to hide the repeated section heading and use the nested spacing. Use <i>[embedded]="true"</i> when placing a
                calendar editor inside your own tab.
            </p>
        </app-docsectiontext>
    `
})
export class GanttFeaturesCustomizationUiPartsTaskEditorTabsDoc {
    readonly code1: Code = {
        html: `<gantt-task-editor-ui>
    <p ganttDependencyNote>Check the handover before linking these tasks.</p>
</gantt-task-editor-ui>`
    };
}
