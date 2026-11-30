import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'diagram-bpmn-xml-use-the-copied-import-panel-doc',
    standalone: true,
    imports: [AppCode, AppDocSectionText],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>
                <i>DiagramBpmnXmlImportUI</i> is the ready-made import panel and ships in the library with the rest of the diagram UI parts, built with library controls. Bind its required <i>importer</i> to the public
                <i>DiagramBpmnXmlImport</i> adapter, which takes the store and the session of the root.
            </p>
        </app-docsectiontext>
        <app-code [code]="codes[0]" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p>
                The panel provides the source controls, the preview, accept and cancel actions and the diagnostics. It does not create another controller or bypass the editing policy of the adapter. The example uses the ordinary managed acceptance.
                Use the earlier lifecycle example when your application requires an approval step or a detached candidate viewport.
            </p>
        </app-docsectiontext>
        <app-docsectiontext>
            <p>
                The candidate status is preparation feedback, not a rendered preview. You can project an application-owned read-only preview into the panel. Keep its detached store lifetime and the page ID of the active root synchronized with the
                import result.
            </p>
        </app-docsectiontext>
    `
})
export class BpmnXmlUseTheCopiedImportPanelDoc {
    readonly codes = [
        {
            typescript: `import { ChangeDetectionStrategy, Component, DestroyRef, inject, signal } from '@angular/core';
import { DiagramBpmnXmlImport, DiagramBpmnXmlImportUI, DiagramModule, createDiagramBpmnLibrary, createDiagramBpmnModule, createDiagramStore, createDiagramSymbolRegistry } from '@openng/optimus-ui/diagram';

@Component({
    selector: 'xml-import-panel-demo',
    imports: [DiagramModule, DiagramBpmnXmlImport, DiagramBpmnXmlImportUI],
    standalone: true,
    template: \`<p-diagram-root #root="pDiagramRoot" [store]="store" [symbols]="registry" [pageId]="pageId()" [navigationOptions]="{ fitMaxZoom: 1.15 }">
        <p-diagram-bpmn-xml-import #importer="diagramBpmnXmlImport" [store]="store" [session]="root.session()">
            <div class="p-4"><p-diagram-bpmn-xml-import-ui [importer]="importer" /></div>
        </p-diagram-bpmn-xml-import>
        <p-diagram-viewport class="min-h-[560px]!" [autoFit]="true" label="Imported BPMN model" />
    </p-diagram-root>\`,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class XmlImportPanelDemo {
    readonly registry = createDiagramSymbolRegistry();
    readonly store = (() => {
        const result = createDiagramStore(
            { schemaVersion: 1, id: 'xml-panel', pages: [{ id: 'page', name: 'Imported model' }], layers: [{ id: 'layer', pageId: 'page', name: 'Shapes' }], nodes: [], connectors: [] },
            { notationModules: [createDiagramBpmnModule()] }
        );

        if (!result.ok) throw Error('Invalid example model.');

        return result.value;
    })();
    readonly pageId = signal('page');
    constructor() {
        for (const symbol of createDiagramBpmnLibrary().symbols) this.registry.register(symbol);
        const unsubscribe = this.store.subscribeCommits(() => this.pageId.set(this.store.getSnapshot().pages[0].id));

        inject(DestroyRef).onDestroy(() => {
            unsubscribe();
            this.registry.dispose();
            this.store.dispose();
        });
    }
}`
        }
    ];
}
