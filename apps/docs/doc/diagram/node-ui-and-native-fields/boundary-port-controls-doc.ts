import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'diagram-node-ui-and-native-fields-boundary-port-controls-doc',
    standalone: true,
    imports: [AppDocSectionText],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>
                Keep body content in <i>pDiagramNodeDef</i>. Put custom boundary buttons in <i>pDiagramNodePortsDef</i>, which renders beside the clipped body and follows the same node transform. Its <i>ports</i> supply configured node-local
                positions before measurement overrides. Mark each button with <i>pDiagramPort</i> for both anchor measurement and connection interaction. See Ports for a complete example.
            </p>
        </app-docsectiontext>
    `
})
export class NodeUiAndNativeFieldsBoundaryPortControlsDoc {}
