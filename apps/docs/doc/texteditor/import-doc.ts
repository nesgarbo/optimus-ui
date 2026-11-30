import { Code } from '@/domain/code';
import { Component } from '@angular/core';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'import-doc',
    standalone: true,
    imports: [AppCode, AppDocSectionText],
    template: `
        <app-docsectiontext>
            <p>The document model and the editing engine are part of optimus-ui itself: there is no third-party editor package to install. An application that never mounts the editor does not bundle them.</p>
            <p><i>TextEditorModule</i> re-exports every part, so a single entry in <i>imports</i> registers the whole editor.</p>
        </app-docsectiontext>
        <app-code [code]="code" [hideToggleCode]="true"></app-code>
    `
})
export class ImportDoc {
    code: Code = {
        typescript: `import { TextEditorModule } from '@openng/optimus-ui/texteditor';`
    };
}
