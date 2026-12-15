import { Component } from '@angular/core';
import { Globe } from '@openng/optimus-ui/effects/globe';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'globe-dark-doc',
    standalone: true,
    imports: [Globe, AppCode, AppDocSectionText],
    template: `
        <app-docsectiontext>
            <p>Set <i>dark</i> to 1 for a dark globe with light dots. Pass your own <i>markers</i> as <i>[latitude, longitude]</i> pairs.</p>
        </app-docsectiontext>
        <div class="card p-0">
            <div class="p-4 bg-surface-900">
                <p-globe [dark]="1" [markers]="markers" markerColor="var(--p-cyan-400)" glowColor="var(--p-blue-500)" [autoRotate]="false" [longitude]="10" [latitude]="35" style="width: min(26rem, 100%); margin: 0 auto" />
            </div>
        </div>
        <app-code [code]="code"></app-code>
    `
})
export class GlobeDarkDoc {
    markers = [
        { location: [40.4168, -3.7038] as [number, number], size: 0.1 },
        { location: [51.5074, -0.1278] as [number, number], size: 0.07 },
        { location: [35.6762, 139.6503] as [number, number], size: 0.07 }
    ];

    code = {
        html: `<p-globe [dark]="1" [markers]="markers" markerColor="var(--p-cyan-400)" glowColor="var(--p-blue-500)" [autoRotate]="false" [longitude]="10" [latitude]="35" />

markers = [
    { location: [40.4168, -3.7038], size: 0.1 },
    { location: [51.5074, -0.1278], size: 0.07 },
    { location: [35.6762, 139.6503], size: 0.07 }
];`
    };
}
