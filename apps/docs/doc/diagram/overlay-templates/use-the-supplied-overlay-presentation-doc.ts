import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'diagram-overlay-templates-use-the-supplied-overlay-presentation-doc',
    standalone: true,
    imports: [AppDocSectionText],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>
                <i>DiagramContextActionsUI</i> supplies a menu surface and command entries on top of the runtime context menu. <i>DiagramTooltip</i> and <i>DiagramContextMenu</i> render a default presentation that <i>defaultPresentation</i> controls.
                Mount only one tooltip renderer per root. Use the runtime parts with replacement definitions for entirely custom UI.
            </p>
            <p>A <i>pDiagramTooltipDef</i> inside <i>p-diagram-tooltip</i> replaces the tooltip content. Set <i>[defaultPresentation]="false"</i> on the part to drop the supplied surface and style the content yourself.</p>
        </app-docsectiontext>
    `
})
export class OverlayTemplatesUseTheSuppliedOverlayPresentationDoc {}
