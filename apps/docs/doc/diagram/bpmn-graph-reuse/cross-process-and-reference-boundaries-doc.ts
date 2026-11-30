import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'diagram-bpmn-graph-reuse-cross-process-and-reference-boundaries-doc',
    standalone: true,
    imports: [AppDocSectionText],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>
                Whole participants paste into a collaboration page. Process content needs an existing compatible pool or lane destination. A normal sequence or association cannot be split across different process and scope destinations, and data
                references cannot silently escape their visibility rules. Validation checks the catalog limits and the complete copied graph before committing.
            </p>
        </app-docsectiontext>
        <app-docsectiontext>
            <p>
                A resolved Call Activity preserves its called page only within the same model. Cross-model reuse requires clearing its target first and choosing the new target explicitly afterward; no process pages or external declarations are
                fetched. A resolved Link throw requires its catch in the fragment, and copied catches and throws get a shared fresh name. Compensation throws require the referenced activities, and boundaries require their attached hosts. Copying only
                a connector requires its captured endpoints. The Link example on the Events page demonstrates the observable rejection of an incomplete required pair.
            </p>
        </app-docsectiontext>
    `
})
export class BpmnGraphReuseCrossProcessAndReferenceBoundariesDoc {}
