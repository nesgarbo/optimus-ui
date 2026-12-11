import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'gantt-examples-follow-the-sun-maintenance-change-language-and-direction-doc',
    standalone: true,
    imports: [AppDocSectionText],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>Choose <strong>العربية</strong> to localize the controls, task names, and dates. The selected handoff keeps its ID, <strong>MH-01</strong>, and its original UTC instants.</p>
            <p>
                Turn on <strong>RTL layout</strong> (<strong>التخطيط من اليمين</strong>) to move the task list to the right. Then turn on <strong>Reverse time</strong> (<strong>عكس الزمن</strong>) to put the earlier dates back on the left while the
                task list stays on the right. <strong>Reset display</strong> (<strong>إعادة ضبط العرض</strong>) restores the original view settings and keeps the selected task.
            </p>
        </app-docsectiontext>
    `
})
export class GanttExamplesFollowTheSunMaintenanceChangeLanguageAndDirectionDoc {}
