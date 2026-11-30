import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'diagram-signal-studio-play-the-instrument-doc',
    standalone: true,
    imports: [AppDocSectionText],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>
                Press <b>Start audio</b> and tune the <b>Low-pass filter</b>: lower the cutoff to soften the sound and raise the resonance to emphasize the edge of the filter. Choose <b>Slow oscillator</b> and change its rate or depth to move the
                filter over time.
            </p>
            <p>
                The eight buttons under the patch bay form a repeating phrase. Select a step, then pick a note or Rest; <b>Step sequencer</b> sets the tempo. Glass arpeggio, Night pulse and Open fifths are three contrasting starting patches, and
                choosing one stops playback. <b>Expand studio</b> gives more room, the module selector brings any module into view at a readable scale, and modules can be dragged to rearrange the instrument.
            </p>
        </app-docsectiontext>
    `
})
export class SignalStudioPlayTheInstrumentDoc {}
