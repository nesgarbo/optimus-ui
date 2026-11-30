import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'diagram-labels-label-stacking-doc',
    standalone: true,
    imports: [AppDocSectionText],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>
                Connector labels paint above ordinary entities in their model layer by default. Set <i>stacking: 'owner'</i> to keep a connector caption with its connector, matching the previous paint order. Node labels stay with their owner unless
                you set <i>stacking: 'layer'</i>; pool headers keep their overlay behavior. Higher model layers still cover lower-layer labels, and parent clipping still applies.
            </p>
            <p>The active text editor appears above scene handles within the viewport. Pan, zoom and rotation update its position without changing saved label coordinates. The transient editor is excluded from saved models and output.</p>
            <p>
                Read-only and restricted labels remain visible and selectable through their owner. They have no Edit action, text cursor or dedicated edit tab stop. Changes to read-only or label permissions take effect immediately; the content
                gateway cancels an active draft when policy changes.
            </p>
            <p>
                Elevated labels use <i>--p-diagram-label-surface</i> for a small readable surface. For saved SVG, raster and print output, set <i>theme.labelSurface</i> to the matching opaque color, or <i>none</i> to omit the surface. Output inherits
                the export theme surface by default (white in the default theme); CSS theme values are not captured automatically.
            </p>
        </app-docsectiontext>
    `
})
export class LabelsLabelStackingDoc {}
