import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'diagram-theming-connector-width-doc',
    standalone: true,
    imports: [AppCode, AppDocSectionText, RouterLink],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>
                <i>--p-diagram-connector-width</i> accepts a non-negative CSS length and defaults to <i>2px</i>; percentages are not supported. <i>DiagramViewport.connectorStrokeScaling</i> defaults to <i>'viewport'</i>, which keeps the width in
                viewport CSS pixels while the Diagram zoom changes. The selection and the focus use the same width with their state colors. Outer CSS transforms of the application still scale the whole viewport.
            </p>
        </app-docsectiontext>
        <app-code [code]="code" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-code [code]="code2" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p>
                Use <i>connectorStrokeScaling="world"</i> when the width must grow and shrink with the graph. Both modes keep the arrow sizes, the decoration vertices, the dash lengths, the node outlines and the picking tolerance. The width is a
                rendering policy, not saved geometry, and live CSS is not captured by export: set the export <i>connectorStrokeScaling</i> and the <i>strokeWidth</i> of <i>styles[id]</i> for saved output. SVG, PNG and browser print default to
                readable viewport widths. See <a routerLink="/diagram" fragment="export-rendered-templates" class="doc-link">Export</a>.
            </p>
        </app-docsectiontext>
    `
})
export class ThemingConnectorWidthDoc {
    code = {
        html: `<p-diagram-root class="review-diagram" [store]="store" pageId="page">
    <p-diagram-viewport connectorStrokeScaling="viewport" />
</p-diagram-root>`
    };
    code2 = {
        scss: `.review-diagram {
    --p-diagram-connector-width: 1.5px;
}`
    };
}
