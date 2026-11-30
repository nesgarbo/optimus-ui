import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'diagram-llms-output-checklist-doc',
    standalone: true,
    imports: [AppDocSectionText],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <ul>
                <li>The packages, the theme preset and the component imports are included.</li>
                <li>The model validates, and the root, page and layer inputs match its records.</li>
                <li>The templates use current public selectors, inputs and contexts.</li>
                <li>The editor parts are imported from the library and placed under their required ancestors.</li>
                <li>The viewport has a size, the results of operations are handled and the owned resources are disposed.</li>
            </ul>
        </app-docsectiontext>
    `
})
export class LlmsOutputChecklistDoc {}
