import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'diagram-signal-studio-what-diagram-supplies-doc',
    standalone: true,
    imports: [AppDocSectionText],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>
                Eight custom nodes, typed ports and public Bezier connectors represent the instrument. One store owns module geometry, configuration and cables, and one session owns selection, navigation, editing and the connection commands. The host
                reads those records and builds an allowlisted native Web Audio graph from them; the runtime itself knows nothing about sound.
            </p>
            <p>The store owns positions, configuration and cables, with atomic edits and Undo and Redo.</p>
            <p>The session owns selection, focus, viewport and the connection gesture, all local to the session.</p>
            <p>The host UI owns the live slider preview and the selected step, which are not saved.</p>
            <p>Native Web Audio and the host own the audio nodes, the scheduling, the analyser samples and the playhead, and make no model writes.</p>
            <p>
                Audio starts only after an explicit Start action. The phrase is scheduled on the audio clock with a short horizon, and animation frames only paint measured samples. Two oscillator voices feed the patched graph and the output passes a
                bounded master gain and a compressor. There is no microphone, upload, external sample, network request or recording. Stop, a hidden page and destruction close the context and clear the callbacks, and a late start promise cannot revive
                a stopped instrument. Reduced motion keeps audio and editing, holds a measured scope snapshot and removes the playhead.
            </p>
        </app-docsectiontext>
    `
})
export class SignalStudioWhatDiagramSuppliesDoc {}
