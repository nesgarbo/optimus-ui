import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';
import { Code } from '@/domain/code';

@Component({
    selector: 'gantt-features-customization-taskbar-templates-bind-a-custom-bar-to-a-report-doc',
    standalone: true,
    imports: [RouterLink, AppDocSectionText, AppCode],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>
                Add <i>exportRepresentationId: 'review-bar'</i> to the <i>pGanttTaskbarDef</i> microsyntax. Register a provider with <i>id: 'review-bar'</i> in <i>options.representations</i>. Its <i>render</i> callback paints portable nodes using the
                supplied report box. The Timeline still uses the Angular template and its chosen shell.
            </p>
            <p>Call <i>root.getActions().captureExportContext()</i>. If the result is successful, pass its value and snapshot to <i>preflightGanttExport</i>.</p>
        </app-docsectiontext>
        <app-code [code]="code1" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p>
                Omit <i>options.content</i> to use the ID captured from the winning definition. To choose a provider directly through report options, set <i>content: &#123; taskbar: 'review-bar' &#125;</i>. That also works with stock bars. An
                explicit <i>content</i> object replaces the captured bindings. <a [routerLink]="'/gantt/features/data-export/portable-content'" class="doc-link">Portable Content</a>
            </p>
            <p>
                <a [routerLink]="'/gantt/features/customization/definition-matching'" class="doc-link">Template matching</a> covers exact selectors and fallbacks.
                <a [routerLink]="'/gantt/features/customization/tooltips'" class="doc-link">Task tooltips</a> shows how to add details for hover and focus.
            </p>
        </app-docsectiontext>
    `
})
export class GanttFeaturesCustomizationTaskbarTemplatesBindACustomBarToAReportDoc {
    readonly code1: Code = {
        typescript: `const capture = root.getActions().captureExportContext();
if (capture.ok) {
    const report = preflightGanttExport(capture.value.snapshot, options, capture.value);
}`
    };
}
