import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'diagram-signal-studio-change-the-signal-path-doc',
    standalone: true,
    imports: [AppDocSectionText],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>
                Select a module to expose its connection handles, then drag an output socket to a compatible input. Sound, notes and movement are distinct connection types, each input accepts one cable, and feedback loops made by the user are
                rejected. Echo has its own bounded feedback control.
            </p>
            <p>
                The <b>Input cables</b> selectors of the selected module run the same public create and reconnect commands and also offer Disconnected. For example, connect <b>Output</b> directly to <b>Oscillator A</b> to hear the voice without the
                mixer, the filter and the echo. A path that is disconnected produces silence and a repair hint.
            </p>
            <p>
                Everything is keyboard accessible: selects use arrows and Enter, and sliders use arrows, Home and End. Undo and Redo restore cables, configuration and positions, and a finished slider gesture is one history entry whose live preview is
                transient. Changing a preset is one transaction. <b>Reset studio</b> restores the initial patch and can itself be undone.
            </p>
        </app-docsectiontext>
    `
})
export class SignalStudioChangeTheSignalPathDoc {}
