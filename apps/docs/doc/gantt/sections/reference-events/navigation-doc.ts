import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'gantt-reference-events-navigation-doc',
    standalone: true,
    imports: [AppDocSectionText],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>Use <i>selectionChange</i>, <i>expandedChange</i>, <i>viewChange</i>, and <i>projectionChange</i> to keep application-owned view inputs in sync.</p>
        </app-docsectiontext>
    `
})
export class GanttReferenceEventsNavigationDoc {}
