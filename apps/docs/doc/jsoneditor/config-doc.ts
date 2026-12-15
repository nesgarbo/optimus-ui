import { Component, signal } from '@angular/core';
import { JsonEditor, type JsonEditorOptions, type JsonValue } from '@openng/optimus-ui/jsoneditor';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'config-doc',
    standalone: true,
    imports: [JsonEditor, AppCode, AppDocSectionText],
    template: `
        <app-docsectiontext>
            <p>In Tree, edit keys or enter JSON literals including quoted strings, arrays and objects. In Form, change strings directly. Press Enter or leave a field to apply the edit. Try a retry count above 5.</p>
            <p>
                Use <i>onValidate</i> for domain rules, <i>textChange</i> for the current draft and <i>validationChange</i> for diagnostics. Object keys must be unique. JSON numbers are exposed as JavaScript numbers, so use strings for long
                identifiers.
            </p>
        </app-docsectiontext>
        <div class="card">
            <p-jsoneditor [(value)]="settings" [options]="options" aria-label="Delivery settings" height="17rem" />
        </div>
        <app-code></app-code>
    `
})
export class ConfigDoc {
    settings = signal<JsonValue>({ retries: 3, sendReceipt: true, channel: 'email' });
    options: JsonEditorOptions = {
        mode: 'form',
        modes: ['form', 'tree', 'code'],
        indentation: 4,
        wrap: true,
        fileName: 'delivery.json',
        onValidate: (value) => {
            const retries = value && typeof value === 'object' && 'retries' in value ? value.retries : null;
            return typeof retries === 'number' && Number.isInteger(retries) && retries >= 0 && retries <= 5 ? null : 'Use a retry count between 0 and 5';
        }
    };
}
