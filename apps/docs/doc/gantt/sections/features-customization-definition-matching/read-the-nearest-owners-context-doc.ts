import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'gantt-features-customization-definition-matching-read-the-nearest-owners-context-doc',
    standalone: true,
    imports: [RouterLink, AppDocSectionText, AppCode],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>
                Declare chart definitions under their Gantt root and resource definitions in the resource panel that renders them. Each definition gets its current payload through the implicit template variable. A child in a task bar can inject
                <i>GANTT_TASKBAR_CONTEXT</i>, and a child in a resource row can inject <i>GANTT_RESOURCE_CONTEXT</i>.
            </p>
            <p>See <a [routerLink]="'/gantt/reference/slots-contexts'" class="doc-link">Slots and contexts</a> for the tokens and their entry points.</p>
        </app-docsectiontext>
    `
})
export class GanttFeaturesCustomizationDefinitionMatchingReadTheNearestOwnersContextDoc {}
