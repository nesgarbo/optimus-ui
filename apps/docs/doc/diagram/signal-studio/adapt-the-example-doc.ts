import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'diagram-signal-studio-adapt-the-example-doc',
    standalone: true,
    imports: [AppDocSectionText],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>
                The source consists of the demo, <i>fixture.ts</i>, <i>audio.ts</i>, two small face and icon components and the styles. The fixture defines the modules, the sockets, the presets and a defensive patch planner. The audio file composes
                oscillator, gain, biquad filter, delay, compressor and analyser nodes. It is a small host implementation for these eight modules, not a general audio runtime: add a module only by extending its socket contract, its parameter bounds
                and its audio mapping together, and never create history entries for analyser samples or sequencer ticks.
            </p>
            <p>The waveform comes from <i>AnalyserNode.getFloatTimeDomainData</i>. Audio availability and routing depend on the browser and the device, and custom Angular node content makes no export-fidelity claim.</p>
        </app-docsectiontext>
    `
})
export class SignalStudioAdaptTheExampleDoc {}
