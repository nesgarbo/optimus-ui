import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'diagram-llms-overview-doc',
    standalone: true,
    imports: [AppDocSectionText],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>
                Use the documentation map to find the relevant pages, then share the guides for your task with the assistant. Include the complete demo source when you need a working component. Diagram follows the same machine-readable conventions as
                the rest of Optimus UI, with one limit that is described below.
            </p>
        </app-docsectiontext>
    `
})
export class LlmsOverviewDoc {}
