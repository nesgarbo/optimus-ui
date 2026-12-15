import { Component } from '@angular/core';
import { DottedMap } from '@openng/optimus-ui/effects/dotted-map';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'dotted-map-hexagon-doc',
    standalone: true,
    imports: [DottedMap, AppCode, AppDocSectionText],
    template: `
        <app-docsectiontext>
            <p>Use <i>dotShape</i> for hexagons, <i>rows</i> for density, <i>dotRadius</i> for dot size and <i>backgroundColor</i> for a fill. Routes are <i>start</i> and <i>end</i> coordinates.</p>
        </app-docsectiontext>
        <div class="card p-0">
            <p-dotted-map
                dotShape="hexagon"
                [rows]="70"
                [dotRadius]="0.5"
                mapColor="color-mix(in srgb, var(--p-text-muted-color) 60%, transparent)"
                backgroundColor="var(--p-surface-900)"
                lineColor="var(--p-pink-400)"
                [routes]="routes"
                [animated]="true"
                style="width: 100%"
            />
        </div>
        <app-code [code]="code"></app-code>
    `
})
export class DottedMapHexagonDoc {
    routes = [
        { start: { lat: 40.42, lng: -3.7 }, end: { lat: 40.71, lng: -74.0 } },
        { start: { lat: 40.42, lng: -3.7 }, end: { lat: 35.68, lng: 139.65 } },
        { start: { lat: 40.71, lng: -74.0 }, end: { lat: -23.55, lng: -46.63 } }
    ];

    code = {
        html: `<p-dotted-map dotShape="hexagon" [rows]="70" [dotRadius]="0.5" mapColor="color-mix(in srgb, var(--p-text-muted-color) 60%, transparent)" backgroundColor="var(--p-surface-900)" lineColor="var(--p-pink-400)" [routes]="routes" [animated]="true" />

routes = [
    { start: { lat: 40.42, lng: -3.7 }, end: { lat: 40.71, lng: -74.0 } },
    { start: { lat: 40.42, lng: -3.7 }, end: { lat: 35.68, lng: 139.65 } }
];`
    };
}
