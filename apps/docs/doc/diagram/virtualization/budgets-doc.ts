import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'diagram-virtualization-budgets-doc',
    standalone: true,
    imports: [AppDocSectionText],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>
                Test your node templates, your connector routes and your editing workflows on the browsers and devices that you support. The size of the model alone does not predict how fast the navigation is, and the rich-view caps do not limit all
                the geometry work or the memory. Measurement keeps the last known geometry of every measured model node until it is deleted, reset or disposed, so the retained geometry grows with the measured model. Recent measurement metadata is
                capped at 2,048 entries.
            </p>
        </app-docsectiontext>
    `
})
export class VirtualizationBudgetsDoc {}
