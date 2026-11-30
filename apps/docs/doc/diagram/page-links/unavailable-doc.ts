import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'diagram-page-links-unavailable-doc',
    standalone: true,
    imports: [AppDocSectionText],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>
                A missing source, or a source without a <i>link</i>, emits no <i>navigatePage</i> event; the example reports this explicitly. A well-formed saved model cannot hold a missing target page or node, and a malformed store update fails
                validation. A navigation request can still become stale between the delivery of the event and the handling of the host, so check the current destination before you navigate and before a deferred reveal.
            </p>
            <p>
                Changing the <i>pageId</i> of the root tears down the drafts and previews of the outgoing page. The choice of the page is host state outside the model history: Undo of a saved graph edit does not navigate back. Reset restores the
                model of the example and its overview.
            </p>
        </app-docsectiontext>
    `
})
export class PageLinksUnavailableDoc {}
