import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'diagram-styling-and-theming-style-content-and-a-specific-path-doc',
    standalone: true,
    imports: [AppDocSectionText, AppCode],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>Node definitions replace content while the runtime retains shape rendering, geometry, selection and clipping. The content shell is optional:</p>
        </app-docsectiontext>
        <app-code [code]="code1" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-code [code]="code2" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-code [code]="code3" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p>
                Selected/focused connectors use the selection role instead of their ordinary color. Their saved dash pattern and decorators remain intact. Use documented data attributes and runtime state classes; Diagram has no universal
                <i>data-slot</i> contract. Node selection is <i>data-selected='true'</i>, not merely the presence of that attribute.
            </p>
            <p>
                The definition does not replace shape geometry or saved labels. Reserve room for labels when combining them with rich content, and avoid broad fallback content that hides a notation's own compartment or lane headers. For an Angular
                component, native editable fields or measured ports, use Node UI. For portable artwork and authored boundaries, use Shapes and Symbols.
            </p>
        </app-docsectiontext>
    `
})
export class StylingAndThemingStyleContentAndASpecificPathDoc {
    code1 = {
        typescript: `import { DiagramModule, DiagramNodeContentUI } from '@openng/optimus-ui/diagram';`
    };
    code2 = {
        html: `<p-diagram-root class="product-diagram" [store]="store" pageId="page">
    <p-diagram-node-content-ui *pDiagramNodeDef="'task'; let node = node" align="start">
        <strong diagramNodeHeader>{{ node.data?.['title'] }}</strong>
        <span diagramNodeBody>{{ node.data?.['detail'] }}</span>
        <small diagramNodeFooter>{{ node.data?.['owner'] }}</small>
    </p-diagram-node-content-ui>
    <!-- Diagram parts -->
</p-diagram-root>`
    };
    code3 = {
        scss: `.product-diagram {
    --p-diagram-node-content-padding: 0.875rem;

}

.product-diagram [data-node-id='revise'] {
    --p-diagram-node-background: light-dark(#fff0da, #3a291b);
    --p-diagram-node-border-color: light-dark(#9a4d10, #ffd09f);
}

.product-diagram [data-connector-id='follow-up'] {
    --p-diagram-connector-color: light-dark(#9a4d10, #ffd09f);
}`
    };
}
