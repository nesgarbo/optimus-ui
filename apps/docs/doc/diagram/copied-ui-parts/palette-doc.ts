import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'diagram-copied-ui-parts-palette-doc',
    standalone: true,
    imports: [AppCode, AppDocSectionText],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>
                For a custom palette, place <i>DiagramPaletteFiltersUI</i>, <i>DiagramPaletteItemsUI</i>, <i>DiagramPalettePagerUI</i> and <i>DiagramPaletteFeedbackUI</i> under one <i>[pDiagramPaletteRoot]</i> and give that root a collection, a
                registry and a target. The complete <i>DiagramPaletteUI</i> hosts its own palette root. Fixture switches, reset buttons and approval simulations belong to the example or to the application: they are not parts of the library.
            </p>
            <div class="doc-tablewrapper">
                <table class="doc-table">
                    <thead>
                        <tr>
                            <th>Class</th>
                            <th>Selector, exportAs</th>
                            <th>Required ancestor or provider</th>
                            <th>Bindings</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr>
                            <td><i>DiagramPaletteUI</i></td>
                            <td><i>p-diagram-palette-ui</i> / <i>pDiagramPaletteUI</i></td>
                            <td>A <i>p-diagram-root</i> and a <i>DiagramPaletteTarget</i> for its <i>target</i>; provides its own palette root</td>
                            <td>
                                <i>collection</i> required <i>DiagramPaletteCollection</i>; <i>registry</i> required <i>DiagramSymbolRegistry</i>; <i>target</i> required <i>DiagramPaletteTarget</i>; <i>label</i>, default <i>Shapes</i>;
                                <i>collapsedByDefault</i> <i>boolean</i>, default <i>false</i>; <i>title</i> <i>string | undefined</i>, default <i>undefined</i>
                            </td>
                        </tr>
                        <tr>
                            <td><i>DiagramPaletteRoot</i></td>
                            <td><i>[pDiagramPaletteRoot]</i> / <i>pDiagramPaletteRoot</i></td>
                            <td>A <i>p-diagram-root</i></td>
                            <td>
                                <i>collection</i> required <i>DiagramPaletteCollection</i>; <i>registry</i> required <i>DiagramSymbolRegistry</i>; <i>target</i> required <i>DiagramPaletteTarget</i>; <i>label</i>, default <i>'Shapes'</i>;
                                <i>collapsedByDefault</i> <i>boolean</i>, default <i>false</i>
                            </td>
                        </tr>
                        <tr>
                            <td><i>DiagramPaletteTarget</i></td>
                            <td><i>[pDiagramPaletteTarget]</i> / <i>pDiagramPaletteTarget</i></td>
                            <td>A <i>p-diagram-root</i>; place it on the viewport</td>
                            <td><i>layerId</i> <i>string</i>, default <i>''</i>; <i>parentId</i> <i>string | undefined</i>, default <i>undefined</i></td>
                        </tr>
                        <tr>
                            <td><i>DiagramPaletteFiltersUI</i></td>
                            <td><i>p-diagram-palette-filters-ui</i> / <i>pDiagramPaletteFiltersUI</i></td>
                            <td>A <i>DiagramPaletteRoot</i></td>
                            <td>None.</td>
                        </tr>
                        <tr>
                            <td><i>DiagramPaletteItemsUI</i></td>
                            <td><i>p-diagram-palette-items-ui</i> / <i>pDiagramPaletteItemsUI</i></td>
                            <td>A <i>DiagramPaletteRoot</i></td>
                            <td><i>title</i>, default <i>'Shapes'</i></td>
                        </tr>
                        <tr>
                            <td><i>DiagramPalettePagerUI</i></td>
                            <td><i>p-diagram-palette-pager-ui</i> / <i>pDiagramPalettePagerUI</i></td>
                            <td>A <i>DiagramPaletteRoot</i></td>
                            <td>None.</td>
                        </tr>
                        <tr>
                            <td><i>DiagramPaletteFeedbackUI</i></td>
                            <td><i>p-diagram-palette-feedback-ui</i> / <i>pDiagramPaletteFeedbackUI</i></td>
                            <td>A <i>DiagramPaletteRoot</i></td>
                            <td><i>statusTemplate</i> <i>DiagramPaletteStatusDef | undefined</i>, default <i>undefined</i></td>
                        </tr>
                    </tbody>
                </table>
            </div>
        </app-docsectiontext>
        <app-code [code]="code" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
    `
})
export class CopiedUiPartsPaletteDoc {
    code = {
        html: `<section pDiagramPaletteRoot [collection]="collection" [registry]="registry" [target]="target">
    <p-diagram-palette-filters-ui />
    <p-diagram-palette-items-ui title="Shapes" />
    <p-diagram-palette-pager-ui />
    <p-diagram-palette-feedback-ui />
</section>`
    };
}
