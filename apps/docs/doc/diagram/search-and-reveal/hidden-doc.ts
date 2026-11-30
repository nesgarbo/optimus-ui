import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'diagram-search-and-reveal-hidden-doc',
    standalone: true,
    imports: [AppDocSectionText],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>
                Collapse <i>Backlog</i> or hide the <i>Audit</i> layer in the graph explorer example, then search for their children. The saved records stay in the results with a reason, while the Select and Reveal actions of the explorer are
                disabled for unavailable entries. The explorer also asks the active geometry, so a fully clipped item is reported too. A locked layer is a different matter from visibility: a visible locked record can still be a query result.
            </p>
            <p>
                The reveal of the session can resolve a collapsed descendant to its visible ancestor. The explorer deliberately does not reveal unavailable results: expand or show the owner with the proper container or layer command first, then pick
                the child. Results can change after an edit, so the explorer checks the current entry again and gives feedback about a changed or unavailable row instead of acting on a stale one.
            </p>
        </app-docsectiontext>
    `
})
export class SearchAndRevealHiddenDoc {}
