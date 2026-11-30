import { Component } from '@angular/core';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'import-doc',
    standalone: true,
    imports: [AppDocSectionText, AppCode],
    template: `
        <app-docsectiontext>
            <p>
                The component is standalone and has nothing to install: the engine that reads, draws and writes PDF files is part of Optimus UI, and it loads when the first editor is shown. The original file is never changed: <i>save</i> makes a new
                one. Text is written in the standard PDF fonts, which have the characters of Latin-1; for Cyrillic, Greek, Asian scripts and the like, give <i>unicodeFont</i> a TrueType or OpenType file, and that text is written, and measured on the
                screen, with it. Without one, such a character is saved as <i>?</i>.
            </p>
            <p>
                The form fields it fills in are text fields, check boxes, radio groups, drop-downs and lists; push buttons and signature fields are left as they are. The annotations are written into the pages as ordinary page content, so every reader
                shows them, and <i>flatten</i> makes the form part of the pages too.
            </p>
            <p><i>workerSrc</i> and <i>assetsUrl</i> belonged to pdf.js, which the editor no longer uses. They are deprecated and do nothing; they stay so that templates written for version 3.0 keep compiling, and they can be removed.</p>
        </app-docsectiontext>
        <app-code [code]="code" [hideToggleCode]="true"></app-code>
    `
})
export class ImportDoc {
    code = {
        typescript: `import { PdfEditor } from '@openng/optimus-ui/pdfeditor';`
    };
}
