import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'diagram-setup-next-steps-doc',
    standalone: true,
    imports: [AppDocSectionText, RouterLink],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>
                Read <a routerLink="/diagram" fragment="architecture-usage" class="doc-link">Architecture</a> to understand the model and the canvas, then try <a routerLink="/diagram" fragment="resize-usage" class="doc-link">Resize</a> or
                <a routerLink="/diagram" fragment="create-connections-usage" class="doc-link">Create a connection</a>. For a larger editor with the toolbar and the panels, see
                <a routerLink="/diagram" fragment="workflow-editor-review-and-change-the-workflow" class="doc-link">Workflow editor</a> and <a routerLink="/diagram" fragment="editor-composition-usage" class="doc-link">Editor composition</a>. Add
                notation modules only when you need their domain rules; <a routerLink="/diagram" fragment="domain-notation-choose-a-model" class="doc-link">Domain notation</a> explains the options.
            </p>
        </app-docsectiontext>
    `
})
export class SetupNextStepsDoc {}
