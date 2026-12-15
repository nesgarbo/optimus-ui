import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { EDITOR_CONTEXT, EditorModule } from '@openng/optimus-ui/editor';
import type { EditorPluginRegistration } from '@openng/optimus-ui/types/editor';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';
import { uppercasePlugin } from '@/plugins/editor';

/** The toolbar half: a widget calling into the plugin's namespace. */
@Component({
    selector: 'plugin-uppercase-doc-buttons',
    standalone: true,
    template: `
        <div class="p-editor-ui-toolbar">
            <button type="button" class="p-editor-ui-menu-item" [disabled]="!ctx.state().hasSelection" (click)="ctx.pluginCommands()['uppercase']?.['run']()">Uppercase</button>
        </div>
    `,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class PluginUppercaseDocButtons {
    readonly ctx = inject(EDITOR_CONTEXT);
}

@Component({
    selector: 'plugin-uppercase-doc',
    standalone: true,
    imports: [EditorModule, PluginUppercaseDocButtons, AppCode, AppDocSectionText],
    template: `
        <app-docsectiontext>
            <p>The minimal plugin: one command, no engine access. It reads the selection with <i>getSelectedText()</i> and writes it back with <i>replaceSelection()</i>, and the command lands under <i>pluginCommands.uppercase</i>.</p>
        </app-docsectiontext>
        <div class="card">
            <p-editor-root [(value)]="value" [plugins]="plugins" ariaLabel="Uppercase plugin">
                <p-editor-toolbar>
                    <plugin-uppercase-doc-buttons />
                </p-editor-toolbar>
                <p-editor-content height="14rem" />
            </p-editor-root>
        </div>
        <app-code></app-code>
    `
})
export class PluginUppercaseDoc {
    readonly value = signal<string | undefined>('<p>Select some text and click Uppercase.</p>');

    readonly plugins: EditorPluginRegistration[] = [uppercasePlugin];
}
