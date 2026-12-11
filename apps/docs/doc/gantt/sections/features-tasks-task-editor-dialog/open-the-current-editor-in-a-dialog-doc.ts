import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'gantt-features-tasks-task-editor-dialog-open-the-current-editor-in-a-dialog-doc',
    standalone: true,
    imports: [AppDocSectionText, RouterLink],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>
                Use <i>pGanttEditorDef</i> to connect the chart's editor session to a PrimeNG Dialog. The definition receives the active task and its draft. In the example, PrimeNG's <i>DialogService</i> mounts the form. The definition's submit and
                cancel actions keep editing tied to the chart's root and Store.
            </p>
            <p>
                The copied task editor enters dates in the root display zone, and each date label names it, for example <strong>Start (Europe/Istanbul)</strong>. Set <i>displayZone</i> on the root, or a zone on the project, to change it. See
                <a [routerLink]="'/gantt/features/internationalization/timezones'" fragment="choose-a-time-that-occurs-twice-or-not-at-all" class="doc-link">Display zones and civil time</a> for times that a daylight-saving change skips or repeats.
            </p>
        </app-docsectiontext>
    `
})
export class GanttFeaturesTasksTaskEditorDialogOpenTheCurrentEditorInADialogDoc {}
