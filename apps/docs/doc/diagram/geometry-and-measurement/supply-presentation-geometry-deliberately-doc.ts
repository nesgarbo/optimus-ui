import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'diagram-geometry-and-measurement-supply-presentation-geometry-deliberately-doc',
    standalone: true,
    imports: [AppDocSectionText, AppCode],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>
                Root <i>sceneOptions</i> accepts stable maps for <i>measurements</i>, <i>portMeasurements</i>, <i>labelMeasurements</i>, <i>rotationOrigins</i>, <i>routes</i> and <i>connectorKinds</i>, plus symbol and routing options. Use the exact
                typed scene contract. These are runtime presentation inputs, not model fields or a silent resize/history edit. An externally supplied route must agree with resolved endpoints; invalid geometry can make the scene unavailable and expose
                diagnostics.
            </p>
        </app-docsectiontext>
        <app-code [code]="code1" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p>
                The application owns supplied maps and their refresh. Keep their signal identity stable until a relevant change, and dispose any observers/workers you create. For export, intentionally choose authored versus measured presentation
                through the export contract; HTML content is not automatically converted to SVG. See the model and Virtualization.
            </p>
        </app-docsectiontext>
    `
})
export class GeometryAndMeasurementSupplyPresentationGeometryDeliberatelyDoc {
    code1 = {
        typescript: `import type { DiagramSceneOptions } from '@openng/optimus-ui/types/diagram';

const presentation: DiagramSceneOptions = {
    measurements: new Map([['request', { width: 220, height: 120 }]])
};`
    };
}
