import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'diagram-ports-pointer-acquisition-and-keyboard-input-doc',
    standalone: true,
    imports: [AppDocSectionText, AppCode],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>
                Ports have a circular <i>22</i> client CSS pixel acquisition radius by default. The visible dot can remain small while its target spans 44px. The radius stays constant across Diagram zoom, device pixel ratio, and positive axis-aligned
                outer CSS scaling. Viewport and ancestor-container clipping still apply.
            </p>
        </app-docsectiontext>
        <app-code [code]="code1" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p>
                <i>portHitRadius</i> accepts finite nonnegative numbers. <i>0</i> disables proximity acquisition while direct controls and keyboard activation remain available. Explicit port controls and edit handles take precedence. Otherwise,
                Diagram chooses the nearest exposed detailed port, with port ID breaking ties. It does not skip an invalid candidate to find a farther valid one. Ordinary buttons, links, and fields retain their events unless marked as port controls.
            </p>
            <p>
                Give each custom button an accessible name. Drag between ports, or activate the source and target buttons with Enter or Space. Escape cancels. <i>[disabled]</i> disables the custom control and excludes that endpoint from pointer and
                keyboard acquisition. Diagram operation permissions also apply. Core still validates capacity, type, and final acceptance.
            </p>
        </app-docsectiontext>
    `
})
export class PortsPointerAcquisitionAndKeyboardInputDoc {
    code1 = {
        html: `<p-diagram-viewport [portHitRadius]="28" />`
    };
}
