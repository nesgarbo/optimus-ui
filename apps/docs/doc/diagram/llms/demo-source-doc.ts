import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'diagram-llms-demo-source-doc',
    standalone: true,
    imports: [AppDocSectionText, RouterLink],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>
                Open the source tab of a demo for its complete imports, data, component and cleanup. The starter in <a routerLink="/diagram" fragment="architecture-first-diagram" class="doc-link">First Diagram</a> is a complete standalone component,
                while the short Usage templates of the feature pages assume an existing store and page. Example controls and fixture data are not runtime requirements, and every import in the examples is a real entry point of the library:
                <i>&#64;openng/optimus-ui/diagram</i> for values and <i>&#64;openng/optimus-ui/types/diagram</i> for types.
            </p>
        </app-docsectiontext>
    `
})
export class LlmsDemoSourceDoc {}
