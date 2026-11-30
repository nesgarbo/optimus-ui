import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'diagram-imports-type-entry-doc',
    standalone: true,
    imports: [AppCode, AppDocSectionText],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>
                The portable records and the contracts of the core are plain TypeScript types in a second, type-only entry point: <i>&#64;openng/optimus-ui/types/diagram</i>. It has no runtime code, so import from it with <i>import type</i>. A type
                that is available from there does not make a runtime value available, and the other way round.
            </p>
        </app-docsectiontext>
        <app-code [code]="code" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p>
                The design token types of the theme are in <i>&#64;openng/optimus-ui-themes/types/diagram</i>. The primary entry names the Angular rendering classes <i>DiagramNode</i>, <i>DiagramConnector</i>, <i>DiagramLabel</i> and
                <i>DiagramPort</i>; the matching records are <i>DiagramNodeRecord</i>, <i>DiagramConnectorRecord</i>, <i>DiagramLabelRecord</i> and <i>DiagramPortRecord</i> in the types entry.
            </p>
        </app-docsectiontext>
    `
})
export class ImportsTypeEntryDoc {
    code = {
        typescript: `import type { DiagramModel, DiagramStore, DiagramSession, DiagramCommit, DiagramNodeRecord } from '@openng/optimus-ui/types/diagram';`
    };
}
