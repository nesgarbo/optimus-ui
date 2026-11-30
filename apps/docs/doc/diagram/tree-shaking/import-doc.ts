import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'diagram-tree-shaking-import-doc',
    standalone: true,
    imports: [AppCode, AppDocSectionText],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>Use <i>DiagramModule</i> when a feature needs the complete base composition. Use the standalone parts when it needs a smaller declaration set.</p>
        </app-docsectiontext>
        <app-code [code]="code" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p>
                Add these three parts to the <i>imports</i> of the component for a canvas with a node template. The viewport still brings its node, connector, label, aids and swimlane rendering. Leaving their names out of the import of your
                application does not remove the rendering that the viewport uses.
            </p>
        </app-docsectiontext>
    `
})
export class TreeShakingImportDoc {
    code = {
        typescript: `import { DiagramRoot, DiagramViewport, DiagramNodeDef } from '@openng/optimus-ui/diagram';`
    };
}
