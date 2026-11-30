import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'diagram-theming-styles-doc',
    standalone: true,
    imports: [AppCode, AppDocSectionText, RouterLink],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>
                Theme tokens control the presentation of the canvas. Authored label colors and symbol paints travel with the saved content, and a local CSS override does not create a model edit or define the appearance of a portable export. There is
                no stylesheet to import: the components load their CSS, and every color, size and radius reads a token of the <i>diagram</i> component of the theme preset. Set the tokens for the whole application with <i>definePreset</i>, or scope a
                CSS variable to a subtree.
            </p>
        </app-docsectiontext>
        <app-code [code]="code" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-code [code]="code2" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p>
                Put the class on an ancestor of the root and of the editor parts you want to restyle. Both ways drive the same variables, and <i>light-dark()</i> follows the applicable <i>color-scheme</i>. Application HTML inside your node templates
                needs its own styling, and the editor parts also use the tokens of the Optimus components they are built from (Button, Select, Dialog and so on).
            </p>
            <p>
                The font family of the canvas and of the editor parts is the <i>diagram.font.family</i> token, <i>inherit</i> in the presets, so the diagram uses the font of your page. Override the token or the CSS variable on the relevant scope to
                use another font. Loading a font in the browser does not embed it in exported files: supply an export font family and a matching approved WOFF2 resource when the output needs that face; see
                <a routerLink="/diagram" fragment="export-rendered-templates" class="doc-link">Export</a>.
            </p>
        </app-docsectiontext>
    `
})
export class ThemingStylesDoc {
    code = {
        typescript: `import { definePreset } from '@openng/optimus-ui-themes';
import Aura from '@openng/optimus-ui-themes/aura';

const MyPreset = definePreset(Aura, {
    components: {
        diagram: {
            node: { background: '{blue.50}', borderColor: '{blue.700}' },
            selection: { color: '{blue.600}' },
            colorScheme: {
                dark: { node: { background: '{blue.950}', borderColor: '{blue.300}' } }
            }
        }
    }
});`
    };
    code2 = {
        scss: `.review-diagram {
    --p-diagram-node-background: light-dark(#eff6ff, #172554);
    --p-diagram-node-border-color: light-dark(#1e40af, #93c5fd);
    --p-diagram-selection-color: light-dark(#1d4ed8, #bfdbfe);
}`
    };
}
