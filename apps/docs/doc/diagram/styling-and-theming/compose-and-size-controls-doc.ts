import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'diagram-styling-and-theming-compose-and-size-controls-doc',
    standalone: true,
    imports: [AppDocSectionText, AppCode],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>
                The showcase composes <i>DiagramEditorUI</i>, independent tools/history/zoom/aids, a sidebar and application-owned step buttons. You can replace any part with your own markup while keeping the public runtime commands and contexts. A
                focused control composition can omit the full editor shell:
            </p>
        </app-docsectiontext>
        <app-code [code]="code1" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-code [code]="code2" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-code [code]="code3" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p>
                Comfortable shell dimensions inherit these overrides. Compact <i>density</i> supplies its own local panel/inspector/control sizes; target the editor to override that preset, as shown in the reference. Keep one inset owner for nested
                panels. The shell stacks non-collapsible panels at narrow widths, but fixed node bounds remain world geometry; fit/zoom determines their screen size. Changing density does not relayout the model. After resizing, use Fit for an
                overview; zoom in to read node content on a narrow screen. Fitting a wide saved workflow does not make its text a responsive HTML layout.
            </p>
            <p>
                Optimus UI controls also consume Optimus UI component themes. A Diagram accent does not automatically redefine every Optimus UI button, accordion or body-appended select overlay. Style those controls through their dependency's theme
                or local markup/classes. The Design Systems demo maps its Optimus UI Button tokens on the same wrapper as its Diagram roles. Primary filled/text controls follow the local accent, secondary text follows the local muted foreground, and
                focus/hover/pressed states use that design's interaction roles. Those dependency tokens are a separate mapping; they are not Diagram runtime tokens. Keep body-appended select overlays in their own theme scope. Tailwind parts use
                HTML/headless controls and shared Diagram roles. Exact projection regions, model scopes and optional imports are listed in UI parts. See Editor composition and Toolbar and actions for working replacements.
            </p>
        </app-docsectiontext>
    `
})
export class StylingAndThemingComposeAndSizeControlsDoc {
    code1 = {
        typescript: `import { DiagramModule, DiagramToolsUI, DiagramCommandGroupUI, DiagramZoomControlsUI } from '@openng/optimus-ui/diagram';`
    };
    code2 = {
        html: `<p-diagram-root class="product-diagram" [store]="store" pageId="page">
    <div class="product-tools" role="group" aria-label="Workflow controls">
        <p-diagram-tools-ui />
        <p-diagram-command-group-ui [commandIds]="['undo', 'redo', 'fit']" />
        <p-diagram-zoom-controls-ui />
    </div>
    <!-- Node definitions and remaining Diagram parts -->
    <p-diagram-viewport label="Workflow" style="height: 28rem" />
</p-diagram-root>`
    };
    code3 = {
        scss: `.product-diagram {
    --p-diagram-panel-padding: 0.875rem;

    --p-diagram-panel-gap: 0.5rem;

    --diagram-inspector-width: 18rem;
    --diagram-control-height: 2.5rem;
}

.product-diagram .product-tools {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: var(--p-diagram-panel-gap);
}`
    };
}
