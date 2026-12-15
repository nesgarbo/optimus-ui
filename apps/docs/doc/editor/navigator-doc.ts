import { Component, signal } from '@angular/core';
import { EditorModule } from '@openng/optimus-ui/editor';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';
import { NavigatorMenuUI, NavigatorTriggerUI, ToolbarUI } from '@/components/editor';
import { DEMO_OUTLINE } from './demo-data';

@Component({
    selector: 'navigator-doc',
    standalone: true,
    imports: [EditorModule, ToolbarUI, NavigatorTriggerUI, NavigatorMenuUI, AppCode, AppDocSectionText],
    template: `
        <app-docsectiontext>
            <p>
                The navigator is a minimap of the document's heading structure. <i>navigator</i> on the root draws the rail; <i>p-editor-navigator</i> adds the interactive half, with a <i>Trigger</i> that opens on hover, focus, Enter, Space or
                ArrowDown and a <i>Menu</i> that lists the headings.
            </p>
            <p>Render the entries as <i>&lt;button role="menuitem"&gt;</i> so the popover's arrow-key navigation picks them up.</p>
        </app-docsectiontext>
        <div class="card">
            <p-editor-root [(value)]="value" navigator ariaLabel="Document with an outline example">
                <p-editor-toolbar>
                    <toolbar-ui />
                </p-editor-toolbar>
                <p-editor-navigator>
                    <p-editor-navigator-trigger>
                        <navigator-trigger-ui />
                    </p-editor-navigator-trigger>
                    <p-editor-navigator-menu>
                        <navigator-menu-ui />
                    </p-editor-navigator-menu>
                </p-editor-navigator>
                <p-editor-content height="18rem" />
            </p-editor-root>
        </div>
        <app-code></app-code>
    `
})
export class NavigatorDoc {
    readonly value = signal<string | undefined>(DEMO_OUTLINE);
}
