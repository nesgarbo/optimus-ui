import { defineEditorPlugin } from '@openng/optimus-ui/editor';

/**
 * The smallest possible plugin: one command, no engine access.
 */
export const uppercasePlugin = defineEditorPlugin('uppercase', (ctx) => ({
    commands: {
        run: () => ctx.replaceSelection(ctx.getSelectedText().toUpperCase())
    }
}));
