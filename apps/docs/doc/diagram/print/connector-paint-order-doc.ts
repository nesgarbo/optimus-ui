import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'diagram-print-connector-paint-order-doc',
    standalone: true,
    imports: [AppDocSectionText],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>
                Source-backed print inherits the <i>edgeLayer</i> of the selected viewport. <i>DiagramExportOptions.edgeLayer</i> can explicitly match that setting, and a conflict fails with <i>render-invalid-options</i>. Detached print defaults to
                <i>below</i> and accepts <i>above</i>; both use committed model order and omit temporary selection and drag elevation.
            </p>
            <p>Changing the policy of the selected viewport invalidates a prepared print plan, so prepare again before requesting browser print. Preparation and the separate user print action keep their lifecycle.</p>
        </app-docsectiontext>
    `
})
export class PrintConnectorPaintOrderDoc {}
