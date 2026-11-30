import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'diagram-pan-and-zoom-usage-doc',
    standalone: true,
    imports: [AppCode, AppDocSectionText],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-code [code]="code" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p>Navigation limits configure session camera behavior. A measurable viewport height is required; zoom does not resize saved nodes.</p>
            <p>This skeleton assumes an initialized <i>store</i> with page <i>page</i>. Create the model, import the styles and dispose the store as shown in the first diagram of the architecture page.</p>
            <p>Pan and zoom change the session's view, not node positions or model history. Start with the root and viewport from First Diagram; navigation needs no optional module.</p>
        </app-docsectiontext>
    `
})
export class PanAndZoomUsageDoc {
    code = {
        html: `<p-diagram-root #root="pDiagramRoot" [store]="store" pageId="page" [navigationOptions]="{ minZoom: 0.4, maxZoom: 1.8 }">
    <button type="button" pDiagramCommand="fit">Fit diagram</button>
    <p-diagram-viewport label="Review workflow" [autoFit]="true" style="height: 24rem">
        <!-- Optional viewport overlays -->
    </p-diagram-viewport>
</p-diagram-root>`,
        typescript: `import { DiagramModule } from '@openng/optimus-ui/diagram';`
    };
}
