import { Component, inject } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { FieldErrorModule } from '@openng/optimus-ui/fielderror';
import { InputTextModule } from '@openng/optimus-ui/inputtext';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'classic-doc',
    standalone: true,
    imports: [ReactiveFormsModule, InputTextModule, FieldErrorModule, AppCode, AppDocSectionText],
    template: `
        <app-docsectiontext>
            <p>
                A classic form works the same way. The directive reads <i>formControl</i>, <i>formControlName</i> and <i>ngModel</i>, and <i>p-fielderror</i> takes the control with <i>[control]</i>. The <i>Validators</i> of Angular are mapped to the
                kinds of a signal form, so <i>minlength</i> becomes <i>minLength</i> and its limit replaces <i>&#123;0&#125;</i> in the text.
            </p>
        </app-docsectiontext>
        <form class="card flex flex-col gap-4 max-w-sm" [formGroup]="form">
            <input pInputText placeholder="Email" formControlName="email" pFieldError />
            <div class="flex flex-col gap-1">
                <input pInputText placeholder="Username" formControlName="username" />
                <p-fielderror [control]="form.controls.username" showWhen="dirty" [messages]="{ minLength: 'Use at least {0} characters' }" />
            </div>
        </form>
        <app-code></app-code>
    `
})
export class ClassicDoc {
    form = inject(FormBuilder).nonNullable.group({
        email: ['', [Validators.required, Validators.email]],
        username: ['', [Validators.required, Validators.minLength(3)]]
    });
}
