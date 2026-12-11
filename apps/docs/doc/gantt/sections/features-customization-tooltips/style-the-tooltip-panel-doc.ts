import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';
import { Code } from '@/domain/code';

@Component({
    selector: 'gantt-features-customization-tooltips-style-the-tooltip-panel-doc',
    standalone: true,
    imports: [AppDocSectionText, AppCode],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>
                The runtime uses <i>data-slot="gantt-task-tooltip"</i> on the tooltip container for default and custom content, including summaries and milestones. Add a root class and put the selector in your global stylesheet after the Gantt
                runtime CSS.
            </p>
        </app-docsectiontext>
        <app-code [code]="code1" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p>The runtime manages hover, keyboard visibility, and the description association. Keep the panel descriptive and put actions in an editor or popover.</p>
        </app-docsectiontext>
    `
})
export class GanttFeaturesCustomizationTooltipsStyleTheTooltipPanelDoc {
    readonly code1: Code = {
        scss: `.harbor-tooltips [data-slot='gantt-task-tooltip'] {
    border-radius: var(--p-content-border-radius, 0.5rem);
    box-shadow: var(--p-overlay-popover-shadow, 0 0.5rem 1.5rem rgb(0 0 0 / 20%));
}`
    };
}
