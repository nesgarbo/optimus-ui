import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'gantt-reference-data-attributes-state-attributes-doc',
    standalone: true,
    imports: [AppDocSectionText],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>The Grid exposes selection through <i>aria-selected</i> on its task rows.</p>
        </app-docsectiontext>
    `
})
export class GanttReferenceDataAttributesStateAttributesDoc {}
