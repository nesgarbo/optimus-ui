import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'gantt-reference-theming-selector-strategy-doc',
    standalone: true,
    imports: [AppDocSectionText, RouterLink],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>
                Scope overrides to the owning Gantt root. Use the documented DOM attributes to target a row or time cell. See <a [routerLink]="'/gantt/features/customization/style'" class="doc-link">Scope style overrides</a> and
                <a [routerLink]="'/gantt/reference/data-attributes'" class="doc-link">Data Attributes</a>.
            </p>
        </app-docsectiontext>
    `
})
export class GanttReferenceThemingSelectorStrategyDoc {}
