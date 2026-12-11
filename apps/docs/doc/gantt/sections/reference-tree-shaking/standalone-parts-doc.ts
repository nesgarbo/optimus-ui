import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'gantt-reference-tree-shaking-standalone-parts-doc',
    standalone: true,
    imports: [AppDocSectionText],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>
                The main entry exports <i>GanttRoot</i>, <i>GanttWorkspace</i>, <i>GanttGrid</i>, <i>GanttTimeline</i>, and the standalone toolbar, editor, and diagnostics parts. Import the individual parts a template uses so the bundler can omit
                unused code. The <i>/resources</i> entry exports the panel, histogram, and resource template directive for standalone imports.
            </p>
        </app-docsectiontext>
    `
})
export class GanttReferenceTreeShakingStandalonePartsDoc {}
