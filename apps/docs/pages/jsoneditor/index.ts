import { Component } from '@angular/core';
import { AppDoc } from '@/components/doc/app.doc';
import { ImportDoc } from '@/doc/jsoneditor/import-doc';
import { BasicDoc } from '@/doc/jsoneditor/basic-doc';
import { FormsDoc } from '@/doc/jsoneditor/forms-doc';
import { ConfigDoc } from '@/doc/jsoneditor/config-doc';
import { ReadonlyDoc } from '@/doc/jsoneditor/readonly-doc';

@Component({
    template: `<app-doc
        docTitle="Angular JSON Editor Component - Optimus UI"
        header="JSON Editor"
        description="Edit JSON as code, plain text, a tree or a form. Each view shares the same document and undo history."
        [docs]="docs"
        [apiDocs]="['JsonEditor']"
    ></app-doc>`,
    standalone: true,
    imports: [AppDoc]
})
export class JsonEditorDemo {
    docs = [
        { id: 'import', label: 'Import', component: ImportDoc },
        { id: 'basic', label: 'Basic', component: BasicDoc },
        { id: 'forms', label: 'Permission conditions', component: FormsDoc },
        { id: 'configuration', label: 'Validation and options', component: ConfigDoc },
        { id: 'readonly', label: 'Read only', component: ReadonlyDoc }
    ];
}
