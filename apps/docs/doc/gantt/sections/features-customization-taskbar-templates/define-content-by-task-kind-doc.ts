import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';
import { Code } from '@/domain/code';
import { code as l1Code } from '../../listings/taskbar-templates-demo-aa8847';
import { code as l2Code } from '../../listings/launch-plan-f3e23d';
import { TaskbarTemplatesDemo } from '../../demos/features-customization-taskbar-templates-taskbar-templates-demo';

@Component({
    selector: 'gantt-features-customization-taskbar-templates-define-content-by-task-kind-doc',
    standalone: true,
    imports: [AppDocSectionText, AppCode, TaskbarTemplatesDemo],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>
                Project a <i>pGanttTaskbarDef</i> into the root. Give the definition a task kind to match <i>task</i>, <i>summary</i>, or <i>milestone</i>. Omit the kind to provide a fallback. Each template receives the task, its schedule and
                accepted snapshot, selection state, accessible label, authored progress, summary rollup, and current layout.
            </p>
            <p>
                The harbor plan sets <i>taskbarShell="none"</i>. Its work definition inherits that setting and paints a crew card with the lead's initials, the task name, completion, and review status. The bottom progress line uses the status color,
                and <i>bar.selected</i> switches the card to its selected style. The card drops to initials and a percentage on a short bar. The milestone definition sets <i>pGanttTaskbarDefShell="default"</i> to keep the native diamond. The
                unmatched summary keeps its native paint and name.
            </p>
            <p>
                Select <strong>Ramp survey</strong> on the Timeline. Drag the bar to move it or drag its finish edge to resize it. Hover or focus the bar to expose the dependency handles. Scroll the Timeline to <strong>Dock sign-off</strong> to see
                the milestone template.
            </p>
        </app-docsectiontext>
        <div class="card">
            <taskbar-templates-demo />
        </div>
        <p class="doc-section-file"><strong>TaskbarTemplatesDemo.ts</strong></p>
        <app-code [code]="l1" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <p class="doc-section-file"><strong>LaunchPlan.ts</strong></p>
        <app-code [code]="l2" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
    `
})
export class GanttFeaturesCustomizationTaskbarTemplatesDefineContentByTaskKindDoc {
    readonly l1: Code = l1Code;
    readonly l2: Code = l2Code;
}
