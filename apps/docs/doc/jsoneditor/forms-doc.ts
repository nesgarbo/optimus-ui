import { Component, signal } from '@angular/core';
import { form, FormField } from '@angular/forms/signals';
import { JsonEditor, type JsonEditorOptions } from '@openng/optimus-ui/jsoneditor';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'forms-doc',
    standalone: true,
    imports: [JsonEditor, FormField, AppCode, AppDocSectionText],
    template: `
        <app-docsectiontext>
            <p>Signal forms receive parsed values. Incomplete JSON stays in the editor and marks the field invalid. Classic forms can use <i>formControl</i>, <i>formControlName</i> or <i>ngModel</i> instead.</p>
        </app-docsectiontext>
        <div class="card">
            <div class="font-semibold mb-2">Condiciones</div>
            <p-jsoneditor aria-label="Condiciones" [formField]="detailsForm.conditions" [options]="editorOptions" height="13rem" />
            @if (detailsForm.conditions().invalid()) {
                <small role="alert">Correct the JSON before saving this permission.</small>
            }
        </div>
        <app-code></app-code>
    `
})
export class FormsDoc {
    details = signal<{ conditions: object | null }>({ conditions: { department: 'sales', approved: true } });
    detailsForm = form(this.details);
    editorOptions: JsonEditorOptions = {
        mode: 'code',
        modes: ['code', 'text', 'tree', 'view'],
        onValidate: (value) => (value === null || (typeof value === 'object' && !Array.isArray(value)) ? null : 'Expected an object or null'),
        labels: { code: 'Código', text: 'Texto', tree: 'Árbol', view: 'Lectura', format: 'Formatear', compact: 'Compactar', valid: 'JSON válido', line: 'Lín', column: 'Col' }
    };
}
