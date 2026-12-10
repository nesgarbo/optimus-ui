import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'dg-reference-ai-doc',
    standalone: true,
    imports: [AppDocSectionText, RouterLink],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>Start with <a [routerLink]="'/datagrid/ai'" fragment="overview" class="doc-link">AI</a>.</p>
            <h3 id="ai-ask-the-grid">Ask the grid</h3>
            <p>See <a [routerLink]="'/datagrid/ai'" fragment="ask-the-grid" class="doc-link">Ask the Grid</a>.</p>
            <p>How <i>gridAssistantRequest</i> builds the prompt and how <i>gridAssistantAnswer</i> checks the answer.</p>
            <ul>
                <li>Column values travel in the prompt as data that the model reads but does not obey.</li>
                <li>The prompt lists for each column only the filters its type has, and gives today's date, so "since Monday" works.</li>
                <li>Only allowed sections and known fields survive the check. A filter the column type does not offer, or a value of the wrong type, is left out.</li>
                <li>With <i>pagination</i> allowed and <i>current</i> given, the page returns to the first when the sort or filters change.</li>
                <li>Without <i>current</i>, the request holds each allowed section empty or at its default.</li>
                <li>The request leaves out the filter query (<i>filterQuery</i>), and the helper does not read the grid.</li>
                <li>The example cuts <i>reply</i>, the model's own sentence, to 200 characters.</li>
            </ul>
            <h3 id="ai-related-docs">Related Docs</h3>
            <ul>
                <li><a [routerLink]="'/datagrid/ai'" fragment="ask-the-grid" class="doc-link">Ask the grid</a></li>
                <li><a [routerLink]="'/datagrid/ai'" fragment="model-connection" class="doc-link">Model connection</a></li>
            </ul>
        </app-docsectiontext>
    `
})
export class DgReferenceAiDoc {}
