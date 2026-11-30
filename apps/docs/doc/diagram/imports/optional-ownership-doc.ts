import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'diagram-imports-optional-ownership-doc',
    standalone: true,
    imports: [AppDocSectionText, RouterLink],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>
                Importing a feature does not create a semantic module, a symbol registry, a worker or a persistence controller for the application. Supply the instances and keep their lifetimes with the owner of the model. Notation modules belong in
                <i>createDiagramStore(..., &#123; notationModules &#125;)</i>; the matching symbols belong in the symbol registry of the root. The notation guides,
                <a routerLink="/diagram" fragment="layout-execution-and-ownership-usage" class="doc-link">Layout execution</a> and <a routerLink="/diagram" fragment="ssr-and-lifecycle-usage" class="doc-link">SSR and lifecycle</a> show these
                boundaries.
            </p>
        </app-docsectiontext>
    `
})
export class ImportsOptionalOwnershipDoc {}
