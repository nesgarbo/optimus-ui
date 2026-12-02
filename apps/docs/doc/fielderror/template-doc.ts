import { Component, signal } from '@angular/core';
import { email, form, FormField, minLength, required } from '@angular/forms/signals';
import { FieldErrorModule } from '@openng/optimus-ui/fielderror';
import { InputTextModule } from '@openng/optimus-ui/inputtext';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'template-doc',
    standalone: true,
    imports: [FormField, InputTextModule, FieldErrorModule, AppCode, AppDocSectionText],
    template: `
        <app-docsectiontext>
            <p>
                A template given to <i>template</i>, or <i>pFieldErrorTemplate</i> on the directive, replaces the message to show the errors in any other way, such as a list or a tooltip. Its implicit context is the list of errors to show, each one
                with its resolved <i>message</i>, and it is rendered only while there are errors to show.
            </p>
        </app-docsectiontext>
        <div class="card flex flex-col gap-4 max-w-sm">
            <input pInputText placeholder="Password" type="password" [formField]="f.password" pFieldError [pFieldErrorAll]="true" [pFieldErrorTemplate]="list" />
            <ng-template #list let-errors>
                <ul class="m-0 pl-4 text-sm text-red-500">
                    @for (error of errors; track error.kind) {
                        <li>{{ error.message }}</li>
                    }
                </ul>
            </ng-template>
        </div>
        <app-code></app-code>
    `
})
export class TemplateDoc {
    model = signal({ password: '' });

    f = form(this.model, (path) => {
        required(path.password, { message: 'The password is required' });
        minLength(path.password, 8, { message: 'Use at least 8 characters' });
    });
}
