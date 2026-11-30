import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'diagram-keyboard-and-input-usage-doc',
    standalone: true,
    imports: [AppCode, AppDocSectionText, RouterLink],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-code [code]="code" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-code [code]="code2" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p>
                Focus the viewport for the graph keys. Native inputs, buttons and IME composition keep their own keyboard ownership. This skeleton assumes an initialized <i>store</i> with the page <i>page</i>; see
                <a routerLink="/diagram" fragment="architecture-first-diagram" class="doc-link">First Diagram</a>.
            </p>
            <p>
                The viewport is a focusable region. Graph focus and graph selection are separate session values. Keyboard handling yields to native controls, to composing text and to events that the application content already handled.
                <i>Tab</i> keeps the normal browser focus traversal.
            </p>
        </app-docsectiontext>
    `
})
export class KeyboardAndInputUsageDoc {
    code = {
        typescript: `import { DiagramModule } from '@openng/optimus-ui/diagram';`
    };
    code2 = {
        html: `<p-diagram-root #root="pDiagramRoot" [store]="store" pageId="page">
    <p-diagram-viewport label="Review workflow" style="height: 24rem">
        <!-- Optional viewport overlays -->
    </p-diagram-viewport>
</p-diagram-root>`
    };
}
