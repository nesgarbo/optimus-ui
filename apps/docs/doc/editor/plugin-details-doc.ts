import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { EDITOR_CONTEXT, EditorModule } from '@openng/optimus-ui/editor';
import type { EditorPluginRegistration } from '@openng/optimus-ui/types/editor';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';
import { detailsPlugin } from '@/plugins/editor';

/** The toolbar half: a widget calling into the plugin's namespace. */
@Component({
    selector: 'plugin-details-doc-buttons',
    standalone: true,
    template: `
        <div class="p-editor-ui-toolbar">
            <button type="button" class="p-editor-ui-menu-item" (click)="ctx.pluginCommands()['details']?.['insert']('Details')">Insert details</button>
        </div>
    `,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class PluginDetailsDocButtons {
    readonly ctx = inject(EDITOR_CONTEXT);
}

@Component({
    selector: 'plugin-details-doc',
    standalone: true,
    imports: [EditorModule, PluginDetailsDocButtons, AppCode, AppDocSectionText],
    template: `
        <app-docsectiontext>
            <p>
                A collapsible block, and the example of a plugin that extends the schema: three nodes contributed through the definition's <i>schema</i> option, round-tripping as plain <i>&lt;details&gt;</i> HTML. Schema contributions are frozen when
                the editor state is built, so the plugin has to be present on the first render.
            </p>
        </app-docsectiontext>
        <div class="card">
            <p-editor-root [(value)]="value" [plugins]="plugins" ariaLabel="Details plugin">
                <p-editor-toolbar>
                    <plugin-details-doc-buttons />
                </p-editor-toolbar>
                <p-editor-content height="14rem" />
            </p-editor-root>
        </div>
        <app-code></app-code>
    `
})
export class PluginDetailsDoc {
    readonly value = signal<string | undefined>('<details open><summary>What is a details block?</summary><div data-details-content><p>A collapsible section. Click Insert to add another, or click a summary to toggle it.</p></div></details><p></p>');

    readonly plugins: EditorPluginRegistration[] = [detailsPlugin];
}
