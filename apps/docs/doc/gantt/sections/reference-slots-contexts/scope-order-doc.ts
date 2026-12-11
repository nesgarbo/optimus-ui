import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'gantt-reference-slots-contexts-scope-order-doc',
    standalone: true,
    imports: [AppDocSectionText, RouterLink],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>Definitions belong to their owning Gantt. An exact match takes precedence over a fallback definition. See <a [routerLink]="'/gantt/features/customization/definition-matching'" class="doc-link">Choose a template and fallback</a>.</p>
        </app-docsectiontext>
    `
})
export class GanttReferenceSlotsContextsScopeOrderDoc {}
