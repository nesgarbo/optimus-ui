import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { EDITOR_CONTEXT, EditorModule } from '@openng/optimus-ui/editor';
import type { EditorPluginRegistration } from '@openng/optimus-ui/types/editor';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';
import { focusPlugin } from '@/plugins/editor';

/** The toolbar half: a widget calling into the plugin's namespace. */
@Component({
    selector: 'plugin-focus-doc-buttons',
    standalone: true,
    template: `
        <div class="p-editor-ui-toolbar">
            <button type="button" class="p-editor-ui-menu-item" (click)="ctx.pluginCommands()['focus']?.['toggle']()">Focus mode</button>
        </div>
    `,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class PluginFocusDocButtons {
    readonly ctx = inject(EDITOR_CONTEXT);
}

@Component({
    selector: 'plugin-focus-doc',
    standalone: true,
    imports: [EditorModule, PluginFocusDocButtons, AppCode, AppDocSectionText],
    template: `
        <app-docsectiontext>
            <p>Dims every block except the one the caret is in. The dimming is a decoration, so it never reaches the value: focus mode is a view concern.</p>
        </app-docsectiontext>
        <div class="card">
            <p-editor-root [(value)]="value" [plugins]="plugins" ariaLabel="Focus plugin">
                <p-editor-toolbar>
                    <plugin-focus-doc-buttons />
                </p-editor-toolbar>
                <p-editor-content height="14rem" />
            </p-editor-root>
        </div>
        <app-code></app-code>
    `
})
export class PluginFocusDoc {
    readonly value = signal<string | undefined>('<p>Click Focus Mode, then move the caret between paragraphs.</p><p>Every block except the one you are in fades out.</p><p>This helps you concentrate on the current line.</p>');

    readonly plugins: EditorPluginRegistration[] = [focusPlugin];
}
