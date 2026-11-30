import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'diagram-palette-usage-doc',
    standalone: true,
    imports: [AppDocSectionText, AppCode],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-code [code]="code1" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-code [code]="code2" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p>Initialize <i>registry</i> and <i>collection</i> with the library example below. Palette and destination must share this root, and layer <i>layer</i> must exist. Release symbol registrations and dispose owned resources on teardown.</p>
            <p>This skeleton assumes an initialized <i>store</i> with page <i>page</i>. Use First Diagram for model creation, style imports and store disposal.</p>
            <p>
                A palette presents reusable symbol or graph items beside a canvas. It owns search and placement state; the application owns its collection, symbol definitions and storage. Import palette behavior from the optional
                <i>&#64;openng/optimus-ui/diagram</i> entry point.
            </p>
        </app-docsectiontext>
    `
})
export class PaletteUsageDoc {
    code1 = {
        typescript: `import { DiagramModule, DiagramPaletteUI, DiagramPaletteTarget } from '@openng/optimus-ui/diagram';`
    };
    code2 = {
        html: `<p-diagram-root #root="pDiagramRoot" [store]="store" pageId="page" [symbols]="registry">
    <p-diagram-palette-ui [collection]="collection" [registry]="registry" [target]="target" title="Shapes" />
    <p-diagram-viewport pDiagramPaletteTarget #target="pDiagramPaletteTarget" layerId="layer" label="Palette destination" style="height: 24rem">
        <!-- Optional viewport overlays -->
    </p-diagram-viewport>
</p-diagram-root>`
    };
}
