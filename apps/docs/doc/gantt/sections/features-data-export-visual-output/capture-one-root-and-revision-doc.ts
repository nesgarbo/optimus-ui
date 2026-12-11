import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'gantt-features-data-export-visual-output-capture-one-root-and-revision-doc',
    standalone: true,
    imports: [AppDocSectionText, AppCode],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>
                The optional <i>&#64;openng/optimus-ui/gantt</i> entry exports <i>preflightGanttExport</i>, <i>exportGantt</i>, and <i>prepareGanttPrint</i>. The nearest public context supplies <i>actions.captureExportContext()</i>. A successful
                capture contains accepted data, configured and projected columns, resolved portable content bindings, selection, projection, and a measured viewport. It contains no framework tree. Roots sharing a Store keep separate view choices.
            </p>
            <p>
                Pass <i>capture.snapshot</i>, options, and the capture as the optional third argument. Omitted schedule columns and content inherit that root's choices. Resource and assignment reports retain their four report-specific default columns
                unless supplied explicitly. Explicit <i>columns: []</i> hides the grid, and <i>content: &#123;&#125;</i> selects built-in content exactly. Two-argument detached calls use their supplied options and the documented four default columns.
                They never infer a root.
            </p>
            <p>
                Project scope includes every collapsed or offscreen task and the full scheduled range. Other scopes are explicit filtered projection, task selection, a neutral measured viewport, and an increasing time range. Full accepted scheduling
                data remains available for calculations and portable providers. Partial, stale, and unsupported schedules reject output. Conflicted output requires <i>allowDiagnosticPlan: true</i> and carries a visible diagnostic-plan label.
            </p>
        </app-docsectiontext>
    `
})
export class GanttFeaturesDataExportVisualOutputCaptureOneRootAndRevisionDoc {}
