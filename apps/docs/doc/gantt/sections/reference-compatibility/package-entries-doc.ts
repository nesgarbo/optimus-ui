import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'gantt-reference-compatibility-package-entries-doc',
    standalone: true,
    imports: [AppDocSectionText, RouterLink],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>
                <i>GanttModule</i> includes <i>GanttResourcePanel</i>, <i>GanttHistogram</i>, and <i>GanttResourceDef</i>. Use the <i>/resources</i> entry for standalone resource imports and <i>queryGanttLoad</i>. Interchange and visual-output
                operations are available from their feature entries. The application's bundler determines what code is retained and when each chunk loads. See <a [routerLink]="'/gantt/reference/tree-shaking'" class="doc-link">Tree shaking</a>.
            </p>
        </app-docsectiontext>
    `
})
export class GanttReferenceCompatibilityPackageEntriesDoc {}
