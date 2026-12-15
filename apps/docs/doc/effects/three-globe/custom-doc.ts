import { Component } from '@angular/core';
import { ThreeGlobe } from '@openng/optimus-ui/effects/three-globe';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'three-globe-custom-doc',
    standalone: true,
    imports: [ThreeGlobe, AppCode, AppDocSectionText],
    template: `
        <app-docsectiontext>
            <p>Pass <i>arcs</i> as coordinate pairs. <i>arcAlt</i> is the peak altitude as a fraction of the radius, and <i>order</i> staggers the first cycle.</p>
        </app-docsectiontext>
        <div class="card p-0">
            <div class="p-4 bg-surface-900">
                <p-three-globe
                    [arcs]="arcs"
                    [arcColors]="['var(--p-amber-500)', 'var(--p-red-500)']"
                    globeColor="var(--p-surface-800)"
                    [rings]="2"
                    [autoRotateSpeed]="8"
                    [longitude]="0"
                    [latitude]="30"
                    style="width: min(30rem, 100%); margin: 0 auto"
                />
            </div>
        </div>
        <app-code [code]="code"></app-code>
    `
})
export class ThreeGlobeCustomDoc {
    arcs = [
        { order: 1, startLat: 40.42, startLng: -3.7, endLat: 40.71, endLng: -74.0, arcAlt: 0.3 },
        { order: 2, startLat: 40.42, startLng: -3.7, endLat: 35.68, endLng: 139.65, arcAlt: 0.5 },
        { order: 3, startLat: 51.5, startLng: -0.13, endLat: -33.87, endLng: 151.2, arcAlt: 0.6 }
    ];

    code = {
        html: `<p-three-globe [arcs]="arcs" [arcColors]="['var(--p-amber-500)', 'var(--p-red-500)']" globeColor="var(--p-surface-800)" [rings]="2" />

arcs = [
    { order: 1, startLat: 40.42, startLng: -3.7, endLat: 40.71, endLng: -74.0, arcAlt: 0.3 },
    { order: 2, startLat: 40.42, startLng: -3.7, endLat: 35.68, endLng: 139.65, arcAlt: 0.5 }
];`
    };
}
