import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { EDITOR_CONTEXT, EditorModule } from '@openng/optimus-ui/editor';
import type { EditorPluginRegistration } from '@openng/optimus-ui/types/editor';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';
import { invisibleCharactersPlugin } from '@/plugins/editor';

/** The toolbar half: a widget calling into the plugin's namespace. */
@Component({
    selector: 'plugin-invisible-characters-doc-buttons',
    standalone: true,
    template: `
        <div class="p-editor-ui-toolbar">
            <button type="button" class="p-editor-ui-menu-item" (click)="ctx.pluginCommands()['invisibleCharacters']?.['toggle']()">Invisible characters</button>
        </div>
    `,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class PluginInvisibleCharactersDocButtons {
    readonly ctx = inject(EDITOR_CONTEXT);
}

@Component({
    selector: 'plugin-invisible-characters-doc',
    standalone: true,
    imports: [EditorModule, PluginInvisibleCharactersDocButtons, AppCode, AppDocSectionText],
    template: `
        <app-docsectiontext>
            <p>Toggles markers for spaces and paragraph breaks, which is how a double space or a stray tab becomes visible. Widget decorations again, so the document is untouched.</p>
        </app-docsectiontext>
        <div class="card">
            <p-editor-root [(value)]="value" [plugins]="plugins" ariaLabel="Invisible characters plugin">
                <p-editor-toolbar>
                    <plugin-invisible-characters-doc-buttons />
                </p-editor-toolbar>
                <p-editor-content height="14rem" />
            </p-editor-root>
        </div>
        <app-code></app-code>
    `
})
export class PluginInvisibleCharactersDoc {
    readonly value = signal<string | undefined>('<p>Toggle invisible characters to reveal spaces and paragraph breaks.</p><p>Useful for spotting double spaces or stray whitespace.</p>');

    readonly plugins: EditorPluginRegistration[] = [invisibleCharactersPlugin];
}
