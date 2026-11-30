import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'diagram-device-teardown-limits-doc',
    standalone: true,
    imports: [AppDocSectionText],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>
                Edit <i>PARTS</i> in <i>fixture.ts</i> to change names, roles or placements, and keep the stable IDs, the unique layer and port identities and the group-child relationships consistent in <i>deviceDocument</i>. The order of
                <i>PARTS</i> is the assembly order and <i>visiblePart</i> holds the housing and isolation rules. <i>inspectPart</i> implements the non-isolating selection and the clearing by a repeated click, and <i>isolatePart</i> refuses hidden or
                missing selections. Change <i>TRANSITION_MS</i> or the easing in <i>clock.ts</i> for another timing, adjust the <i>pDiagramNodeDef</i> SVG cases for the node content and the callout projection for shorter labels. The local
                <i>teardownStyles</i> and <i>detailStyles</i> inherit the surface, text and primary tokens.
            </p>
            <p>
                Replace the surrounding controls while you keep the <i>view</i>, <i>choose</i>, <i>housing</i>, <i>startAssembly</i>, <i>stepAssembly</i>, <i>toggleIsolation</i>, <i>fitPart</i>, <i>clearSelection</i> and <i>reset</i> handlers, so the
                drawing and the keyboard actions share one host state. Grow the fixture only with a deliberate layout, fit envelope, assembly sequence and label plan.
            </p>
            <p>
                This is a finite in-memory educational illustration. It has no CAD or 3D engine, WebGL, dimensions, material model, mechanical simulation, device control, telemetry, persistence or backend, and its custom Angular and SVG node content
                makes no portable export-fidelity claim. Physical touch and native hidden-tab behavior need their own verification in the target environment. See also the pages on groups and containers, geometry and measurement and controlled state.
            </p>
        </app-docsectiontext>
    `
})
export class DeviceTeardownLimitsDoc {}
