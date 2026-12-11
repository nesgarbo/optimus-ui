import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'gantt-reference-tree-shaking-ui-parts-doc',
    standalone: true,
    imports: [AppDocSectionText, RouterLink],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>Import the toolbar and editor parts inside the route that uses them. See <a [routerLink]="'/gantt/features/customization/ui-parts'" class="doc-link">UI Parts</a> for the available widgets and their styles.</p>
        </app-docsectiontext>
    `
})
export class GanttReferenceTreeShakingUiPartsDoc {}
