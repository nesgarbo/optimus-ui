import { Component, signal } from '@angular/core';
import { form, FormField, maxLength, minLength, required } from '@angular/forms/signals';
import { FieldErrorModule } from '@openng/optimus-ui/fielderror';
import { InputTextModule } from '@openng/optimus-ui/inputtext';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'messages-doc',
    standalone: true,
    imports: [FormField, InputTextModule, FieldErrorModule, AppCode, AppDocSectionText],
    template: `
        <app-docsectiontext>
            <p>
                <i>messages</i> overrides the text by error kind, as a string or as a function of the error, and it takes precedence over the message of the rule and over the translation. <i>&#123;0&#125;</i> in a text is replaced with the limit of
                the rule. <i>showAll</i> shows every error of the field instead of the first one.
            </p>
            <p>
                The default texts are in <i>translation.validation</i> of the configuration, by error kind: <i>required</i>, <i>email</i>, <i>min</i>, <i>max</i>, <i>minLength</i>, <i>maxLength</i>, <i>pattern</i>, <i>minDate</i>, <i>maxDate</i> and
                <i>invalid</i>.
            </p>
        </app-docsectiontext>
        <div class="card flex flex-col gap-4 max-w-sm">
            <input pInputText placeholder="Username" [formField]="f.username" pFieldError [pFieldErrorMessages]="messages" [pFieldErrorAll]="true" />
        </div>
        <app-code></app-code>
    `
})
export class MessagesDoc {
    model = signal({ username: '' });

    messages = {
        required: 'Choose a username',
        minLength: (error: { limit?: unknown }) => 'At least ' + error.limit + ' characters, please',
        maxLength: 'No more than {0} characters'
    };

    f = form(this.model, (path) => {
        required(path.username);
        minLength(path.username, 4);
        maxLength(path.username, 8);
    });
}
