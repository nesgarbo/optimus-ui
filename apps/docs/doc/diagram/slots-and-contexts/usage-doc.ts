import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'diagram-slots-and-contexts-usage-doc',
    standalone: true,
    imports: [AppCode, AppDocSectionText, RouterLink],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-code [code]="code" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-code [code]="code2" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p>
                The fields of a template context are already unwrapped. Component content injects <i>DIAGRAM_NODE_CONTEXT</i> instead and reads its signal-backed values. This skeleton assumes an initialized <i>store</i> with the page <i>page</i>; see
                <a routerLink="/diagram" fragment="architecture-first-diagram" class="doc-link">First Diagram</a>.
            </p>
            <p>
                Diagram supplies readonly scene and model values, and explicit actions, to custom content. Place each part under the ancestor that provides its context. A named projection region is an Angular content selector, while a template
                definition is a typed <i>TemplateRef</i> with a context envelope: the two have different contracts.
            </p>
        </app-docsectiontext>
    `
})
export class SlotsAndContextsUsageDoc {
    code = {
        typescript: `import { DiagramModule } from '@openng/optimus-ui/diagram';`
    };
    code2 = {
        html: `<p-diagram-root #root="pDiagramRoot" [store]="store" pageId="page">
    <ng-container *pDiagramNodeDef="'task'; let node = node; let actions = actions">
        <strong>{{ node.data?.['title'] }}</strong>
        <button type="button" (click)="actions.setData({ title: 'Reviewed' })">Mark reviewed</button>
    </ng-container>
    <!-- Diagram parts -->
</p-diagram-root>`
    };
}
