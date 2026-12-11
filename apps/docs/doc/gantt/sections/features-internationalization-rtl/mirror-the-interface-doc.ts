import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'gantt-features-internationalization-rtl-mirror-the-interface-doc',
    standalone: true,
    imports: [AppDocSectionText],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>Set <i>direction="rtl"</i> to mirror the chart's inline layout. Use logical properties such as <i>margin-inline-start</i> in your custom parts. Confirm that column resize and disclosure work with the mirrored keyboard direction.</p>
        </app-docsectiontext>
    `
})
export class GanttFeaturesInternationalizationRtlMirrorTheInterfaceDoc {}
