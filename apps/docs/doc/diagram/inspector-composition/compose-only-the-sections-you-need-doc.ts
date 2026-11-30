import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'diagram-inspector-composition-compose-only-the-sections-you-need-doc',
    standalone: true,
    imports: [AppDocSectionText],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>
                The custom sidebar specimen uses <i>DiagramLabelUI</i> and <i>DiagramTransformUI</i> directly. <i>DiagramArrangeUI</i> and <i>DiagramConnectorPropertiesUI</i> are independent sections too. Each injects the nearest selection model; the
                host of the specimen provides one with <i>providers: [DiagramSelectionInspectorModel]</i>, so the sections share it. Preserve an empty-selection hint and expose <i>model.status()</i> in your own reserved status region; sections alone
                do not render all the generic inspector's feedback.
            </p>
            <p>
                For complete control over presentation, the runtime <i>DiagramInspector</i> accepts <i>pDiagramInspectorDef</i>. Its context provides selected IDs, selected scene nodes, command states, <i>execute(id)</i>,
                <i>availability(action)</i> and <i>apply(action)</i> through the public authoring gateway. See Overlays and UI-parts reference.
            </p>
        </app-docsectiontext>
    `
})
export class InspectorCompositionComposeOnlyTheSectionsYouNeedDoc {}
