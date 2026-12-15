import { Component } from '@angular/core';
import { JsonEditor } from '@openng/optimus-ui/jsoneditor';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'readonly-doc',
    standalone: true,
    imports: [JsonEditor, AppCode, AppDocSectionText],
    template: `
        <app-docsectiontext>
            <p>Use <i>readonly</i> to lock all views. The View mode always prevents editing. Search the tree by key or value and expand a branch to inspect its contents.</p>
        </app-docsectiontext>
        <div class="card">
            <p-jsoneditor [data]="receipt" mode="view" [modes]="['view', 'code']" readonly aria-label="Delivery receipt" height="16rem" />
        </div>
        <app-code></app-code>
    `
})
export class ReadonlyDoc {
    receipt = { reference: 'DL-2048', status: 'Delivered', destination: { city: 'Madrid', postcode: '28001' } };
}
