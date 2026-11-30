import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'diagram-search-and-reveal-reveal-doc',
    standalone: true,
    imports: [AppDocSectionText],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>
                <i>session.select([id])</i> changes the selection. <i>session.focus(id)</i> provides a keyboard focus identity. <i>session.reveal(id)</i> recenters at the existing zoom; it does not zoom to fit and does not select. The
                <b>Reveal and focus</b>
                action of the explorer combines the three and gives the keyboard focus to the canvas. For the navigation mechanics see the pan and zoom page.
            </p>
            <p>
                The example above frames only the nearby Request and Backlog at first. <i>Fit</i> fits the visible page, and <b>Return to nearby tasks</b> repeats the local framing. Auto-fit is one-shot in the examples that enable it. Offscreen
                availability is about the visibility of the model and the scene, not about whether a rich DOM view is mounted; see the virtualization page.
            </p>
        </app-docsectiontext>
    `
})
export class SearchAndRevealRevealDoc {}
