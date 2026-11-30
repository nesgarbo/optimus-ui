import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'diagram-copied-ui-parts-texts-doc',
    standalone: true,
    imports: [AppCode, AppDocSectionText],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>
                Every part takes its texts from the English defaults (<i>DIAGRAM_UI_MESSAGES</i>), then from the <i>text</i> record of the root, then from its own <i>messages</i> input, so an entry that you leave out keeps the previous layer.
                <i>DiagramUIMessages</i> lists the keys, and <i>&#123;name&#125;</i>-style placeholders are filled where an entry names them. Use it for translation and for the wording of your product.
            </p>
        </app-docsectiontext>
        <app-code [code]="code" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
    `
})
export class CopiedUiPartsTextsDoc {
    code = {
        html: `<p-diagram-toolbar-ui [messages]="{ toolbarTitle: 'Editor de flujo', fit: 'Ajustar' }" />`
    };
}
