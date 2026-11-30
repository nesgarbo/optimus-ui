import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'diagram-pages-and-layers-navigation-doc',
    standalone: true,
    imports: [AppDocSectionText],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>
                Choosing a page emits a request to the host. The example updates its page signal and remounts the viewport, so the new page gets an initial fit. Navigation is a local choice, not a history entry: Undo restores saved page and layer
                changes, while the host still decides which page to display. Auto-fit is one-shot; use Fit again after a size change.
            </p>
            <p>
                Changing the <i>pageId</i> of the root disposes the owned transient work and the subscriptions of the outgoing session before it binds the new one. The DOM observers of the root and the viewport follow their own component lifetimes,
                and the proposals of another editor remain its own. Removing the active page does not make the store choose a replacement: the host must supply a surviving page. An obsolete <i>pageId</i> gives an unavailable scene, and an empty model
                is supported. Several roots can keep independent page choices over the stores they own.
            </p>
            <p>
                An insertion layer is host state too. Bind it to the real insertion operation, as the example does with <i>drawing.execute(spec, bounds)</i>. Selecting a layer alone changes no existing record and does not make every insertion tool
                use that layer. See the drawing and palette pages for their insertion bindings.
            </p>
        </app-docsectiontext>
    `
})
export class PagesAndLayersNavigationDoc {}
