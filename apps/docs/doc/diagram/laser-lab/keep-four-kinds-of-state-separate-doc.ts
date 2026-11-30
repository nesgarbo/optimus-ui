import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'diagram-laser-lab-state-doc',
    standalone: true,
    imports: [AppDocSectionText],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>Four kinds of state have one owner each.</p>
            <ul class="list-disc pl-6 grid gap-1">
                <li><b>Diagram store</b>: object identities, bounds, mirror rotations and metadata, with ordinary rotation Undo and Redo.</li>
                <li><b>Diagram session</b>: the selected mirror, the focused object, the active tool and the viewport, with no model edits.</li>
                <li><b>Host UI</b>: the chosen level, the hints and the visibility of the mirror controls, with no model edits.</li>
                <li><b>Host solver and finite clock</b>: beam segments, the visible segment count and the result, with no model edits.</li>
            </ul>
            <p>
                Firing, pausing, stepping, hints and navigation never write the model. A rotation or a history step cancels a running beam clock and shows the newly computed path. Restart and level changes cancel the playback, replace the fixture,
                clear the history, clear the success cue of the active run and select A; they are fresh puzzle starts and not undoable business edits, so Undo does not recover the level choice.
            </p>
            <p>
                There is no autoplay. A hidden document pauses the clock and returning leaves it paused until Resume. Destruction cancels the pending timeout and removes the subscriptions and the media-query and visibility listeners before the store
                is disposed. Reduced motion shows the complete fired path with no traveling marker and no scheduled progression, and before a valid route Step shows the replay sequence statically. Playback progress stays readable without live
                announcements of segments or animation frames.
            </p>
            <p>
                Completion follows the activated live route and not the host clock. Before activation, mirror changes leave the beam hidden and the result Ready. After activation, any committed valid route completes the level at once, including a
                route restored by Undo or Redo. A move to an invalid route clears the current success and the advance; returning to a valid one gives a new cue. Once completed, the unchanged level keeps its success and its Next level or Replay action
                through Fire, Pause, Step and Resume, because replay timing is separate from persistent completion. The compact result strip above the canvas reserves its space, so success never shifts or covers the bench. A short receiver pulse
                accompanies the static check, and reduced motion keeps the check without the pulse. The strip makes one polite announcement for each new valid-route transition without moving focus or advancing on its own; unchanged renders, pan,
                zoom, selection and replay do not repeat it.
            </p>
            <p>
                During pointer rotation the live path is provisional: release commits its route, while Escape restores the previous route without recording or celebrating the preview. Completed-level records survive navigation inside the mounted
                session, an activated invalid route removes the record of the current level, and Replay lab clears all records.
            </p>
        </app-docsectiontext>
    `
})
export class LaserLabStateDoc {}
