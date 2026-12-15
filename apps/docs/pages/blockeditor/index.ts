import { AppDoc } from '@/components/doc/app.doc';
import { AccessibilityDoc } from '@/doc/blockeditor/accessibility-doc';
import { BasicDoc } from '@/doc/blockeditor/basic-doc';
import { FormsDoc } from '@/doc/blockeditor/forms-doc';
import { ImportDoc } from '@/doc/blockeditor/import-doc';
import { PicturesDoc } from '@/doc/blockeditor/pictures-doc';
import { PTComponent } from '@/doc/blockeditor/pt/PTComponent';
import { Component } from '@angular/core';

@Component({
    template: `<app-doc
        docTitle="Angular Block Editor Component - Optimus UI"
        header="BlockEditor"
        description="BlockEditor is a block-based editor on the editing engine of the library: headings, lists, to-dos, quotes, code and pictures from a slash menu, with handles to add, drag and move blocks."
        [docs]="docs"
        [apiDocs]="['BlockEditor']"
        [ptDocs]="ptComponent"
        themeDocs="blockeditor"
    ></app-doc>`,
    standalone: true,
    imports: [AppDoc]
})
export class BlockEditorDemo {
    docs = [
        {
            id: 'import',
            label: 'Import',
            component: ImportDoc
        },
        {
            id: 'basic',
            label: 'Basic',
            component: BasicDoc
        },
        {
            id: 'pictures',
            label: 'Pictures and Menu',
            component: PicturesDoc
        },
        {
            id: 'forms',
            label: 'Forms',
            component: FormsDoc
        },
        {
            id: 'accessibility',
            label: 'Accessibility',
            component: AccessibilityDoc
        }
    ];

    ptComponent = PTComponent;
}
