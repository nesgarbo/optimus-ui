import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'diagram-theming-inheritance-doc',
    standalone: true,
    imports: [AppDocSectionText, RouterLink],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>
                Custom properties inherit. A more local declaration overrides an inherited one, and normal CSS specificity and source order choose between declarations on the same element. A token whose value refers to another token, for example
                <i>&#123;primary.color&#125;</i>, is resolved where the theme declares it, on the document. Overriding <i>--p-primary-color</i> on a descendant therefore does not recompute the selection, handle and guide colors that were defined from
                it. Set the <i>diagram</i> variables you need locally when you coordinate a complete design, and remember that a declaration on a viewport affects its descendants, not its sibling controls. See
                <a routerLink="/diagram" fragment="styling-and-theming-usage" class="doc-link">Styling and theming</a> for a practical guide and <a routerLink="/diagram" fragment="signal-studio-patch-a-sound" class="doc-link">Signal studio</a> for a
                complete example with scoped variables, custom HTML nodes and switchable palettes.
            </p>
        </app-docsectiontext>
    `
})
export class ThemingInheritanceDoc {}
