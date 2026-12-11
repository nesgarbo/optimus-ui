import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'gantt-features-customization-ui-parts-try-the-parts-doc',
    standalone: true,
    imports: [RouterLink, AppDocSectionText, AppCode],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>
                Open the <a [routerLink]="'/gantt/features/scheduling/task-authoring'" class="doc-link">task authoring demo</a> to try the copied parts together. Select a task and open its editor, then try the resource editor or the toolbar commands.
                The source tabs show where each widget is mounted.
            </p>
        </app-docsectiontext>
    `
})
export class GanttFeaturesCustomizationUiPartsTryThePartsDoc {}
