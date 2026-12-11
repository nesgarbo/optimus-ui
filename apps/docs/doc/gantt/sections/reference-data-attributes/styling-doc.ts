import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'gantt-reference-data-attributes-styling-doc',
    standalone: true,
    imports: [AppDocSectionText, RouterLink],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>Scope selectors to the intended Gantt and part. Use the <a [routerLink]="'/gantt/reference/theming'" fragment="css-variables" class="doc-link">Gantt CSS variables</a> for colors and other values that apply across the component.</p>
        </app-docsectiontext>
    `
})
export class GanttReferenceDataAttributesStylingDoc {}
