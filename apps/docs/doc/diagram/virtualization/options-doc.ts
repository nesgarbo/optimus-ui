import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'diagram-virtualization-options-doc',
    standalone: true,
    imports: [AppCode, AppDocSectionText],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>Set <i>maxNodes</i> and <i>maxConnectors</i> to cap the mounted rich components. The other queried geometry stays visible as aggregate SVG runs.</p>
        </app-docsectiontext>
        <app-code [code]="code" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
    `
})
export class VirtualizationOptionsDoc {
    code = {
        typescript: `import type { DiagramVirtualizationOptions } from '@openng/optimus-ui/types/diagram';

const virtualization: DiagramVirtualizationOptions = {
    maxNodes: 80,
    maxConnectors: 120
};`
    };
}
