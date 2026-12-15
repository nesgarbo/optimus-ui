import { Component, signal } from '@angular/core';
import { JsonEditor, type JsonValue } from '@openng/optimus-ui/jsoneditor';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'basic-doc',
    standalone: true,
    imports: [JsonEditor, AppCode, AppDocSectionText],
    template: `
        <app-docsectiontext>
            <p>Bind a JSON value with <i>[(value)]</i>. Try editing the delivery rules in Tree, changing a flag in Form or searching with Ctrl/Cmd+F in Code. Ctrl/Cmd+Shift+F formats the document. Use Ctrl/Cmd+Z to undo.</p>
        </app-docsectiontext>
        <div class="card">
            <p-jsoneditor [(value)]="rules" aria-label="Delivery rules" height="23rem" />
        </div>
        <app-code></app-code>
    `
})
export class BasicDoc {
    rules = signal<JsonValue>({
        name: 'Priority delivery',
        active: true,
        regions: ['Madrid', 'Valencia'],
        limits: { minimumOrder: 45, maxWeight: 12.5 },
        signatureRequired: false
    });
}
