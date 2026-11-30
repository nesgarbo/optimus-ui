import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'diagram-architecture-usage-doc',
    standalone: true,
    imports: [AppCode, AppDocSectionText, RouterLink],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>
                Import <i>DiagramModule</i> for the root, viewport and template definitions. The editor parts (toolbar, palette, inspector, workspace, persistence and output panels) ship in the same entry point, so a complete editor needs no extra
                package. Add them to the standalone component's <i>imports</i> array only when you use them.
            </p>
        </app-docsectiontext>
        <app-code [code]="code" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-code [code]="code2" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p>
                The tree above is an anatomy map: it shows how the runtime and the editor parts compose an editor. Declare only the parts your application needs. The store holds the model and the history; the root supplies the interaction session.
                The viewport renders shapes, connectors, labels, guides and swimlane controls from that state. Node templates, overlay definitions and inspector content let you add application UI while the runtime keeps the editing behavior.
            </p>
            <p>
                This skeleton assumes an initialized <i>store</i>, a symbol registry and a palette <i>collection</i>, and host-owned <i>page</i>, <i>layer</i> and <i>aids</i> signals. <i>changePage</i> selects a page and a valid insertion layer. See
                <a routerLink="/diagram" fragment="editor-composition-usage" class="doc-link">Editor composition</a> for the complete setup. The editor parts are ordinary components of the library, built from its own button, select and input
                components, and the shell is optional.
            </p>
            <p>
                The persistence panel uses a <i>persistence</i> controller and your <i>loader</i> and <i>saver</i> callbacks, as shown in <a routerLink="/diagram" fragment="save-and-load-usage" class="doc-link">Save and Load</a>. The output panel
                adds SVG, PNG, JPEG and print; <i>exportOptions</i> supplies portable artwork and theme settings, and custom HTML node content is not captured by detached output. See
                <a routerLink="/diagram" fragment="export-rendered-templates" class="doc-link">Export</a>. <a routerLink="/diagram" fragment="choose-a-layout-choose-by-graph" class="doc-link">Layouts</a> and the notations can be added independently.
            </p>
            <p>
                Start with <a routerLink="/diagram" fragment="architecture-first-diagram" class="doc-link">First Diagram</a> below for a complete canvas without the editor panels.
                <a routerLink="/diagram" fragment="setup-installation" class="doc-link">Setup</a> covers installation and the theme.
            </p>
        </app-docsectiontext>
    `
})
export class ArchitectureUsageDoc {
    code = {
        typescript: `import { DiagramModule, DiagramEditorUI, DiagramToolbarUI, DiagramCanvasUI, DiagramInspectorUI, DiagramPaletteUI, DiagramPaletteTarget } from '@openng/optimus-ui/diagram';`
    };
    code2 = {
        html: `<p-diagram-root [store]="store" [pageId]="page()" [symbols]="symbols" [aidOptions]="aids()">
    <p-diagram-node-content-ui *pDiagramNodeDef="'task'; let node = node" align="start">
        <strong diagramNodeHeader>{{ node.data?.['title'] }}</strong>
        <label diagramNodeBody>Title <input pDiagramField="title" aria-label="Task title" /></label>
        <small diagramNodeFooter>{{ node.data?.['status'] }}</small>
    </p-diagram-node-content-ui>

    <p-diagram-editor-ui>
        <p-diagram-toolbar-ui title="Workflow editor">
            <p-diagram-view-controls-ui [(aidOptions)]="aids" />
        </p-diagram-toolbar-ui>

        <p-diagram-persistence-ui [store]="store" [controller]="persistence" [loader]="loader" [saver]="saver" />
        <p-diagram-output-ui filename="workflow" [baseOptions]="exportOptions" />

        <p-diagram-workspace-ui [activeLayerId]="layer()" (layerChange)="layer.set($event)" (pageChange)="changePage($event)" />

        <p-diagram-palette-ui diagramEditorStart [collection]="collection" [registry]="symbols" [target]="target" title="Shapes" />

        <p-diagram-canvas-ui>
            <p-diagram-viewport pDiagramPaletteTarget #target="pDiagramPaletteTarget" [layerId]="layer()" label="Workflow editor" [autoFit]="true" style="height: 32rem">
                <p-diagram-context-menu />
                <p-diagram-user-handle commandId="duplicate">
                    <button *pDiagramUserHandleDef="let handle" type="button" [disabled]="!handle.command.available" [title]="handle.command.reason" (click)="handle.execute()">Duplicate</button>
                </p-diagram-user-handle>
            </p-diagram-viewport>
        </p-diagram-canvas-ui>

        <p-diagram-inspector-ui diagramEditorEnd />
    </p-diagram-editor-ui>
</p-diagram-root>`
    };
}
