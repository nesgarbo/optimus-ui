import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'diagram-export-connector-paint-order-doc',
    standalone: true,
    imports: [AppCode, AppDocSectionText],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>
                <i>DiagramExportOptions.edgeLayer</i> accepts <i>below</i> or <i>above</i>. With a rendered source, omission inherits the current setting of that viewport, an explicit matching value is accepted and a conflicting value fails with
                <i>render-invalid-options</i>. Select an explicit <i>viewport.exportSource()</i> when a root owns several viewports; an export option does not override the viewport.
            </p>
            <p>
                Detached output defaults to <i>below</i> and accepts both. <i>below</i> places each connector immediately below its highest endpoint body; <i>above</i> paints strokes and attached decorations above the node bodies inside each authored
                model layer. Owner captions stay next to their connector, default and layer captions and ports stay above strokes, and layer isolation and clipping remain effective.
            </p>
        </app-docsectiontext>
        <app-code [code]="code" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p>
                SVG, PNG and print use the committed order and exclude temporary selection or drag elevation and the editor chrome. An active model preview still fails capture, and a policy change of the viewport invalidates a pending capture and
                prepared print; prepare again with the new setting.
            </p>
        </app-docsectiontext>
    `
})
export class ExportConnectorPaintOrderDoc {
    code = {
        typescript: `import type { DiagramExportOptions } from '@openng/optimus-ui/types/diagram';

const options: DiagramExportOptions = { edgeLayer: 'above' };`
    };
}
