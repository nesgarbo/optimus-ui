import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'diagram-slots-and-contexts-overlay-envelopes-doc',
    standalone: true,
    imports: [AppCode, AppDocSectionText],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <div class="doc-tablewrapper">
                <table class="doc-table">
                    <thead>
                        <tr>
                            <th>Definition</th>
                            <th>Payload fields</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr>
                            <td><i>pDiagramInspectorDef</i></td>
                            <td><i>selectedIds</i>, the scene <i>nodes</i>, the <i>commands</i> states, <i>execute(id)</i>, <i>availability(action)</i> and <i>apply(action)</i>.</td>
                        </tr>
                        <tr>
                            <td><i>pDiagramUserHandleDef</i></td>
                            <td><i>command</i>, the nullable <i>node</i>, the nullable <i>position</i> and <i>execute()</i>.</td>
                        </tr>
                        <tr>
                            <td><i>pDiagramContextMenuDef</i></td>
                            <td><i>commands</i>, <i>execute(id)</i> and <i>close()</i>.</td>
                        </tr>
                        <tr>
                            <td><i>pDiagramTooltipDef</i></td>
                            <td><i>text</i>.</td>
                        </tr>
                    </tbody>
                </table>
            </div>
            <p>
                Each exported template context (<i>DiagramInspectorTemplateContext</i>, <i>DiagramUserHandleTemplateContext</i>, <i>DiagramMenuTemplateContext</i>, <i>DiagramTooltipTemplateContext</i>) adds <i>$implicit</i> and <i>context</i> with
                the same payload. Place the definition inside its mounted inspector, user handle, context menu or tooltip. Custom templates keep the responsibility for names, disabled states, menu roles and focusable controls.
            </p>
            <p>
                <i>DiagramUserHandle</i> requires <i>commandId</i>, and <i>nodeId</i> is optional: without it the first selected node is used. Its default offset is <i>&#123; x: 0, y: -12 &#125;</i> in screen pixels, and the position is null for a
                node that is hidden, clipped or rotated. <i>DiagramTooltipTrigger</i> requires the text of <i>pDiagramTooltip</i> and shares the overlay owner of the root.
            </p>
            <p>
                Use a part context when custom content needs its own class or local state. The four part tokens expose readonly signals and stable action functions, and their companion types are <i>DiagramInspectorPartContext</i>,
                <i>DiagramUserHandlePartContext</i>, <i>DiagramContextMenuPartContext</i> and <i>DiagramTooltipPartContext</i>. They work in projected content and in definition templates, and nested parts provide separate instances. Injecting a token
                outside its matching part throws.
            </p>
            <p>This inspector content keeps a display preference local to the application while it reads the current selection:</p>
        </app-docsectiontext>
        <app-code [code]="code" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p>
                Place <i>&lt;selection-summary /&gt;</i> inside <i>&lt;p-diagram-inspector&gt;</i> under your root and add <i>SelectionSummary</i> to the <i>imports</i> of the host component. To use it as a replacement definition, write
                <i>&lt;selection-summary *pDiagramInspectorDef /&gt;</i> in the same inspector.
            </p>
        </app-docsectiontext>
    `
})
export class SlotsAndContextsOverlayEnvelopesDoc {
    code = {
        typescript: `import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { DIAGRAM_INSPECTOR_CONTEXT } from '@openng/optimus-ui/diagram';

@Component({
    selector: 'selection-summary',
    template: \`
        <button type="button" (click)="expanded.set(!expanded())">Selection details</button>
        @if (expanded()) {
            <p>{{ inspector.selectedIds().length }} selected</p>
        }
    \`,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class SelectionSummary {
    readonly inspector = inject(DIAGRAM_INSPECTOR_CONTEXT);
    readonly expanded = signal(false);
}`
    };
}
