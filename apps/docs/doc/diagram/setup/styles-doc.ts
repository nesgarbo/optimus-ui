import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'diagram-setup-styles-doc',
    standalone: true,
    imports: [AppCode, AppDocSectionText, RouterLink],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>
                There are no Diagram stylesheets to import and no <i>&#64;primeui/diagram-style</i> package. The structural CSS of the canvas and of the editor parts is loaded by the components the first time they render, and every color, size and
                radius reads a design token of the <i>diagram</i> component of your preset, for example <i>diagram.node.background</i> or <i>diagram.selection.color</i>. Override a token for the whole application with <i>definePreset</i>, or for one
                subtree with the matching CSS variable.
            </p>
        </app-docsectiontext>
        <app-code [code]="code" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p>
                The canvas inherits the font family of the page unless you set <i>diagram.font.family</i>. Light and dark values come from the color scheme of the preset, so the canvas follows the dark mode selector of your theme configuration.
                <a routerLink="/diagram" fragment="theming-styles" class="doc-link">Theming</a> lists every token and the CSS variable that carries it.
            </p>
        </app-docsectiontext>
    `
})
export class SetupStylesDoc {
    code = {
        typescript: `import { definePreset } from '@openng/optimus-ui-themes';
import Aura from '@openng/optimus-ui-themes/aura';

const MyPreset = definePreset(Aura, {
    components: {
        diagram: {
            node: { borderRadius: '6px' },
            connector: { width: '1.5px' }
        }
    }
});`
    };
}
