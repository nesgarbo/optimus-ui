import { Component } from '@angular/core';
import { Noise } from '@openng/optimus-ui/effects/noise';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'noise-options-doc',
    standalone: true,
    imports: [Noise, AppCode, AppDocSectionText],
    template: `
        <app-docsectiontext>
            <p>Raise <i>patternScaleX</i> and <i>patternScaleY</i> for chunky grain, set <i>color</i> and <i>patternAlpha</i>, and slow it down with <i>patternRefreshInterval</i>.</p>
        </app-docsectiontext>
        <div class="card p-0 overflow-hidden">
            <div class="relative overflow-hidden" style="height: 14rem; background: var(--p-surface-900)">
                <p-noise color="var(--p-amber-400)" [patternAlpha]="90" [patternScaleX]="3" [patternScaleY]="3" [patternRefreshInterval]="6" />
            </div>
        </div>
        <app-code [code]="code"></app-code>
    `
})
export class NoiseOptionsDoc {
    code = {
        html: `<div class="relative overflow-hidden" style="height: 14rem; background: var(--p-surface-900)">
    <p-noise color="var(--p-amber-400)" [patternAlpha]="90" [patternScaleX]="3" [patternScaleY]="3" [patternRefreshInterval]="6" />
</div>`
    };
}
