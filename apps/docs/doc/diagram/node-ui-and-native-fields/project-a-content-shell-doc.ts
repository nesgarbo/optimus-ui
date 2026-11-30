import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'diagram-node-ui-and-native-fields-project-a-content-shell-doc',
    standalone: true,
    imports: [AppDocSectionText],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>
                The <i>DiagramNodeContentUI</i> provides <i>diagramNodeHeader</i>, <i>diagramNodeBody</i> and <i>diagramNodeFooter</i> regions. Unmarked content also enters the body. <i>align</i> defaults center and supports start. This shell is
                presentation only; it supplies no node/context provider and writes no model data.
            </p>
            <p>
                Saved labels render in their own runtime layer. The general editor specimens omit their center title when authored labels exist. A rich card can use a separate metadata header, but it must reserve space so an authored label does not
                overprint its form. HTML content does not become portable SVG artwork in exports.
            </p>
        </app-docsectiontext>
    `
})
export class NodeUiAndNativeFieldsProjectAContentShellDoc {}
