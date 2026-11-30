import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'diagram-page-links-host-doc',
    standalone: true,
    imports: [AppDocSectionText],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>
                <i>session.navigationTarget(sourceId)</i> returns the reference saved on a node, <i>&#123; pageId, nodeId? &#125;</i>, or null. <i>root.followLink(sourceId)</i> emits <i>navigatePage</i> when that reference exists. It does not change
                the page signal of the host.
            </p>
            <p>
                Handle <i>(navigatePage)</i> by validating the destination, updating the <i>pageId</i> of the root and revealing after the new session and viewport have rendered. The example above checks that the store and the page are still current
                before it applies its deferred reveal. For a node target it calls <i>session.reveal(id)</i> and <i>focus(id)</i>; for a page it calls <i>fit()</i>. Your application can choose another zoom, selection or focus policy. Never pass screen
                coordinates or the session of the outgoing page into the destination.
            </p>
            <p>
                Reveal recenters without changing the current zoom. Focus and selection are different things: focus supports keyboard navigation, while <i>select([id])</i> changes the selection. Focus cannot make a hidden target visible. A collapsed
                descendant reveals its visible ancestor, and a missing or fully hidden target may produce no viewport movement. Decide whether your application should show that reason, or ask for an expansion or a visible layer, instead of promising
                that every link moves the view.
            </p>
        </app-docsectiontext>
    `
})
export class PageLinksHostDoc {}
