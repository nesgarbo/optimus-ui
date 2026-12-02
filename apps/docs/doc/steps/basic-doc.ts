import { Component } from '@angular/core';
import { MenuItem } from '@openng/optimus-ui/api';
import { StepsModule } from '@openng/optimus-ui/steps';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'basic-doc',
    standalone: true,
    imports: [StepsModule, AppCode, AppDocSectionText],
    template: `
        <app-docsectiontext>
            <p>
                Steps requires a collection of menuitems as its <i>model</i>, and <i>activeIndex</i> marks the current step. The items are not clickable by default, because <i>readonly</i> is enabled: the steps only indicate where the user is in a
                wizard.
            </p>
        </app-docsectiontext>
        <div class="card">
            <p-steps [model]="items" [activeIndex]="1" />
        </div>
        <app-code></app-code>
    `
})
export class BasicDoc {
    items: MenuItem[] = [{ label: 'Personal' }, { label: 'Seat' }, { label: 'Payment' }, { label: 'Confirmation' }];
}
