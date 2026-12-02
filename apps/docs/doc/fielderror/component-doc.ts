import { Component, signal } from '@angular/core';
import { form, FormField, required } from '@angular/forms/signals';
import { FieldErrorModule } from '@openng/optimus-ui/fielderror';
import { InputTextModule } from '@openng/optimus-ui/inputtext';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'component-doc',
    standalone: true,
    imports: [FormField, InputTextModule, FieldErrorModule, AppCode, AppDocSectionText],
    template: `
        <app-docsectiontext>
            <p>
                <i>p-fielderror</i> is the same message as a component, for a layout where the message does not go right after the control. Pass it a signal form field with <i>[field]</i>. <i>showWhen</i> chooses <i>interacted</i> (the default:
                changed or left), <i>touched</i> (only after leaving), <i>dirty</i> (only after changing) or <i>always</i>.
            </p>
        </app-docsectiontext>
        <div class="card flex flex-col gap-4 max-w-sm">
            <div class="flex flex-col gap-1">
                <label for="fielderror-touched">Shown after leaving the field</label>
                <input pInputText id="fielderror-touched" [formField]="f.touched" aria-describedby="fielderror-touched-error" />
                <p-fielderror id="fielderror-touched-error" [field]="f.touched" showWhen="touched" />
            </div>
            <div class="flex flex-col gap-1">
                <label for="fielderror-always">Always shown</label>
                <input pInputText id="fielderror-always" [formField]="f.always" aria-describedby="fielderror-always-error" />
                <p-fielderror id="fielderror-always-error" [field]="f.always" showWhen="always" />
            </div>
        </div>
        <app-code></app-code>
    `
})
export class ComponentDoc {
    model = signal({ touched: '', always: '' });

    f = form(this.model, (path) => {
        required(path.touched, { message: 'This field is required' });
        required(path.always, { message: 'This field is required' });
    });
}
