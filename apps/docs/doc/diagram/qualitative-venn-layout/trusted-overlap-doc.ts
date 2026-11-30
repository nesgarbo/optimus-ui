import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'diagram-qualitative-venn-layout-trusted-overlap-doc',
    standalone: true,
    imports: [AppDocSectionText],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>
                Ordinary providers must return footprints that do not overlap. The intentional overlap of the sets is granted only to the <b>exact built-in vennDiagramLayout instance</b>. Its controller captures the real body geometry and
                independently validates the returned circle geometry, all inclusion and exclusion regions, the spacing, the pins and the containment. A custom object with <i>id: venn</i>, copied capabilities or copied result metadata cannot be
                granted an overlap exception, and a custom executor that uses the trusted instance must still return valid Venn geometry.
            </p>
            <p>
                Both complete examples use public Angular and layout imports and never start by themselves. Restart cancels the job and disposes the previous store, and Angular owns the subscriptions of the directive, the controller and the teardown
                of the session of the root. The layout execution page explains worker delivery and the stale-input rules that all families share.
            </p>
        </app-docsectiontext>
    `
})
export class QualitativeVennLayoutTrustedOverlapDoc {}
