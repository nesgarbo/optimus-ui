import { Component, signal } from '@angular/core';
import { email, form, FormField, minLength, required } from '@angular/forms/signals';
import { FieldErrorModule } from '@openng/optimus-ui/fielderror';
import { InputTextModule } from '@openng/optimus-ui/inputtext';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'basic-doc',
    standalone: true,
    imports: [FormField, InputTextModule, FieldErrorModule, AppCode, AppDocSectionText],
    template: `
        <app-docsectiontext>
            <p>
                The <i>pFieldError</i> directive adds the error message after a control, with no markup. It works with <i>[formField]</i>, <i>formControl</i>, <i>formControlName</i> and <i>ngModel</i>, on a native input and on any component. It shows
                the first error as soon as the user changes the field or leaves it, links the input to the message with <i>aria-describedby</i> and takes the text from the message of the rule, or from the translation of the configuration.
            </p>
        </app-docsectiontext>
        <div class="card flex flex-col gap-4 max-w-sm">
            <input pInputText placeholder="Email" [formField]="f.email" pFieldError />
            <input pInputText placeholder="Name" [formField]="f.name" pFieldError [pFieldErrorAll]="true" />
        </div>
        <app-code></app-code>
    `
})
export class BasicDoc {
    model = signal({ email: '', name: '' });

    f = form(this.model, (path) => {
        required(path.email, { message: 'Email is required' });
        email(path.email);
        required(path.name);
        minLength(path.name, 3);
    });
}
