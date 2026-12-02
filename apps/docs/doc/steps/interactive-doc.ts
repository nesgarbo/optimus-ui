import { Component } from '@angular/core';
import { MenuItem } from '@openng/optimus-ui/api';
import { StepsModule } from '@openng/optimus-ui/steps';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'interactive-doc',
    standalone: true,
    imports: [StepsModule, AppCode, AppDocSectionText],
    template: `
        <app-docsectiontext>
            <p>
                Set <i>readonly</i> to false to make the items clickable. Steps does not move by itself: it emits <i>activeIndexChange</i> with the index of the clicked item and the application updates <i>activeIndex</i>. An item with a
                <i>command</i> also runs it when it is clicked, and an item with <i>disabled</i> cannot be selected.
            </p>
        </app-docsectiontext>
        <div class="card">
            <p-steps [model]="items" [activeIndex]="activeIndex" [readonly]="false" (activeIndexChange)="activeIndex = $event" />
        </div>
        <app-code></app-code>
    `
})
export class InteractiveDoc {
    activeIndex = 0;

    items: MenuItem[] = [{ label: 'Personal' }, { label: 'Seat' }, { label: 'Payment' }, { label: 'Confirmation', disabled: true }];
}
