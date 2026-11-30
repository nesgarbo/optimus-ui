import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'diagram-shapes-theme-defaults-and-authored-paints-doc',
    standalone: true,
    imports: [AppDocSectionText, AppCode],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>
                Ordinary shapes use the Diagram theme's node fill and stroke. Built-in symbol graphics use <i>nodeFill</i> and <i>currentColor</i> to follow those paints. Keep these values when the artwork should adapt to the active light or dark
                theme.
            </p>
            <p>
                A symbol node's <i>config.fill</i> and <i>config.stroke</i> can override graphic paints; explicit hexadecimal colors keep their authored value when the theme changes. The authored example also sets its label's <i>font.color</i> so its
                text remains readable against the chosen fill. Choose related fill, stroke and label colors together. The basic geometry example leaves all three to the theme.
            </p>
        </app-docsectiontext>
        <app-code [code]="code1" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p>This helper creates a record; it does not insert it into an existing editor. The complete examples initialize a store with the records. For later insertion, use the editor's connection gateway as described in Symbols.</p>
        </app-docsectiontext>
    `
})
export class ShapesThemeDefaultsAndAuthoredPaintsDoc {
    code1 = {
        typescript: `import { createDiagramSymbolNode } from '@openng/optimus-ui/diagram';

const node = createDiagramSymbolNode(definition, {
    id: 'authored-decision',
    pageId: 'page',
    layerId: 'layer',
    bounds: { x: 0, y: 0, width: 160, height: 120 },
    config: { fill: '#dbeafe', stroke: '#1e40af' }
});`
    };
}
