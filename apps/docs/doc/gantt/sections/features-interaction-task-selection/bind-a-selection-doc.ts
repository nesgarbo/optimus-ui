import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'gantt-features-interaction-task-selection-bind-a-selection-doc',
    standalone: true,
    imports: [AppDocSectionText, AppCode],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>
                Use <i>[(selection)]</i> or a <i>selection</i> input and <i>selectionChange</i> handler. Each entry is a <i>GanttTaskRef</i> with a project and task ID. The array keeps the order in which tasks were selected.
                <i>selectionChange</i> fires once per gesture with the full list. An application control can select several references in a single call to <i>actions.select(refs)</i>.
            </p>
        </app-docsectiontext>
    `
})
export class GanttFeaturesInteractionTaskSelectionBindASelectionDoc {}
