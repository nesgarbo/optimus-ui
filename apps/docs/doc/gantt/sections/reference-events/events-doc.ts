import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'gantt-reference-events-events-doc',
    standalone: true,
    imports: [AppDocSectionText],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>Bind outputs on <i>&lt;p-gantt-root&gt;</i>. Interaction outputs describe user actions and gesture previews. Use <i>commit</i> to read the result of an accepted transaction.</p>
        </app-docsectiontext>
    `
})
export class GanttReferenceEventsEventsDoc {}
