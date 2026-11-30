import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'diagram-overlay-templates-respect-coordinate-and-visibility-ownership-doc',
    standalone: true,
    imports: [AppDocSectionText],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>
                The user handle anchors to the selected node's world bounds. The viewport transforms it; inverse zoom keeps its control size and offset in CSS pixels. Hidden nodes, a clipped anchor or active node rotation suppress its position. Do
                not apply a second world-to-screen transform in the custom template.
            </p>
            <p>
                Context-menu and tooltip popovers use client coordinates and clamp to the browser viewport. Menus and tooltips are root-scoped; opening a menu dismisses a tooltip. The tooltip associates its ID with the invoker's
                <i>aria-describedby</i> and removes that association when hidden or destroyed. Escape/dismissal and disconnected anchors follow the runtime's cleanup.
            </p>
        </app-docsectiontext>
    `
})
export class OverlayTemplatesRespectCoordinateAndVisibilityOwnershipDoc {}
