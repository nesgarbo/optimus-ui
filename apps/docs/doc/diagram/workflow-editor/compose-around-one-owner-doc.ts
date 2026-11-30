import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'diagram-workflow-editor-compose-around-one-owner-doc',
    standalone: true,
    imports: [AppDocSectionText],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>
                The host creates and disposes the store. <i>p-diagram-root</i> owns the session, the selection and the editing policy around it, and <i>DiagramEditorUI</i> places the supplied toolbar, workspace, palette, canvas and inspector into
                their regions. It creates no model or history of its own. The view controls emit aid options that the host binds back into the root.
            </p>
            <p>
                The workspace changes the active page and the insertion layer, and the host resolves the requested IDs against the current snapshot so Undo or a removal cannot leave an absent page or layer selected. The palette has its own collection
                and symbol registry, and <i>DiagramPaletteTarget</i> ties insertion to the viewport and the layer.
            </p>
            <p>
                Step labels use <i>layout: 'centered-inside'</i>, so resizing keeps the text centered and clipped to the shape. Each side uses <i>DiagramSidebarUI</i> and its content stays mounted while hidden. The inspector composes the label,
                transform, connector and arrange sections around the selection model of the root, and its multiline review note is ordinary component state that never enters the model or its history.
            </p>
        </app-docsectiontext>
    `
})
export class WorkflowEditorComposeAroundOneOwnerDoc {}
