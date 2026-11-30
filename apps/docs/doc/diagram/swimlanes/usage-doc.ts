import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'diagram-swimlanes-usage-doc',
    standalone: true,
    imports: [AppCode, AppDocSectionText],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>
                Import the diagram module and author the <i>pool</i> of a node: its ordered lanes and, optionally, its phases. Edit it through <i>root.session().swimlanes</i>. The viewport mounts the swimlane tools by itself, so do not add a second
                tool surface.
            </p>
        </app-docsectiontext>
        <app-code [code]="codes[0]" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p>This skeleton assumes an initialized <i>store</i> with a page called <i>page</i>; the first diagram of the architecture page shows how to create the model, load the styles and dispose of the store.</p>
        </app-docsectiontext>
        <app-docsectiontext>
            <p>
                A pool organizes ordinary diagram content into lanes, optionally partitioned by phases. It uses the same model, store and history as any other node. Generic pool authoring adds no BPMN participant or process semantics; use the BPMN
                pools and messages page when you need them.
            </p>
        </app-docsectiontext>
    `
})
export class SwimlanesUsageDoc {
    readonly codes = [
        {
            typescript: `import { DiagramModule } from '@openng/optimus-ui/diagram';`,
            html: `<p-diagram-root #root="pDiagramRoot" [store]="store" pageId="page">
    <p-diagram-viewport label="Swimlane workflow" style="height: 24rem">
        <!-- Optional viewport overlays -->
    </p-diagram-viewport>
</p-diagram-root>`
        }
    ];
}
