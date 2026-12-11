import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'gantt-getting-started-llms-gantt-pages-doc',
    standalone: true,
    imports: [AppDocSectionText, RouterLink],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>Start with the overview, setup, and architecture. Add the specific reference for the bindings, events, or template contexts you need.</p>
            <ul>
                <li><a href="/raw/docs/gantt.md" target="_blank" rel="noopener noreferrer" class="doc-link">Gantt overview</a></li>
                <li><a href="/raw/docs/gantt/getting-started/setup.md" target="_blank" rel="noopener noreferrer" class="doc-link">Setup</a></li>
                <li><a href="/raw/docs/gantt/getting-started/architecture.md" target="_blank" rel="noopener noreferrer" class="doc-link">Architecture</a></li>
                <li><a href="/raw/docs/gantt/features/customization/ui-parts.md" target="_blank" rel="noopener noreferrer" class="doc-link">UI Parts</a></li>
                <li><a href="/raw/docs/gantt/reference/api.md" target="_blank" rel="noopener noreferrer" class="doc-link">API</a></li>
                <li><a href="/raw/docs/gantt/reference/events.md" target="_blank" rel="noopener noreferrer" class="doc-link">Events</a></li>
                <li><a href="/raw/docs/gantt/reference/slots-contexts.md" target="_blank" rel="noopener noreferrer" class="doc-link">Slots and contexts</a></li>
            </ul>
            <p>Use the <a [routerLink]="'/gantt/reference/api'" fragment="generated-declarations" class="doc-link">rendered API</a> to check generated declarations. The raw API page includes the written guide and its demo source.</p>
        </app-docsectiontext>
    `
})
export class GanttGettingStartedLlmsGanttPagesDoc {}
