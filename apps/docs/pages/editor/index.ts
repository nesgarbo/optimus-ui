import { Component } from '@angular/core';
import { AppDoc } from '@/components/doc/app.doc';
import { AccessibilityDoc } from '@/doc/editor/accessibility-doc';
import { ArchitectureDoc } from '@/doc/editor/architecture-doc';
import { BasicDoc } from '@/doc/editor/basic-doc';
import { BlockCompleteDoc } from '@/doc/editor/block-complete-doc';
import { BlockDoc } from '@/doc/editor/block-doc';
import { BlockMenuDoc } from '@/doc/editor/block-menu-doc';
import { BlockquoteDoc } from '@/doc/editor/blockquote-doc';
import { BoldDoc } from '@/doc/editor/bold-doc';
import { CodeBlockDoc } from '@/doc/editor/code-block-doc';
import { CodeDoc } from '@/doc/editor/code-doc';
import { ColorsDoc } from '@/doc/editor/colors-doc';
import { ContextToolbarDoc } from '@/doc/editor/context-toolbar-doc';
import { ControlledDoc } from '@/doc/editor/controlled-doc';
import { DataAttributesDoc } from '@/doc/editor/data-attributes-doc';
import { DocumentDoc } from '@/doc/editor/document-doc';
import { EventsDoc } from '@/doc/editor/events-doc';
import { FontDoc } from '@/doc/editor/font-doc';
import { FormsDoc } from '@/doc/editor/forms-doc';
import { HeadingDoc } from '@/doc/editor/heading-doc';
import { HistoryDoc } from '@/doc/editor/history-doc';
import { HorizontalRuleDoc } from '@/doc/editor/horizontal-rule-doc';
import { ImageDoc } from '@/doc/editor/image-doc';
import { ImportDoc } from '@/doc/editor/import-doc';
import { ItalicDoc } from '@/doc/editor/italic-doc';
import { LinkDoc } from '@/doc/editor/link-doc';
import { ListDoc } from '@/doc/editor/list-doc';
import { MarkdownDoc } from '@/doc/editor/markdown-doc';
import { MentionDoc } from '@/doc/editor/mention-doc';
import { MigrationDoc } from '@/doc/editor/migration-doc';
import { NavigatorDoc } from '@/doc/editor/navigator-doc';
import { PTComponent } from '@/doc/editor/pt/PTComponent';
import { PluginCharacterCountDoc } from '@/doc/editor/plugin-character-count-doc';
import { PluginDetailsDoc } from '@/doc/editor/plugin-details-doc';
import { PluginEmojiDoc } from '@/doc/editor/plugin-emoji-doc';
import { PluginFocusDoc } from '@/doc/editor/plugin-focus-doc';
import { PluginInvisibleCharactersDoc } from '@/doc/editor/plugin-invisible-characters-doc';
import { PluginTypographyDoc } from '@/doc/editor/plugin-typography-doc';
import { PluginUppercaseDoc } from '@/doc/editor/plugin-uppercase-doc';
import { PluginsDoc } from '@/doc/editor/plugins-doc';
import { PrintDoc } from '@/doc/editor/print-doc';
import { ReadonlyDoc } from '@/doc/editor/readonly-doc';
import { SecurityDoc } from '@/doc/editor/security-doc';
import { SlashCommandsDoc } from '@/doc/editor/slash-commands-doc';
import { SlotsContextsDoc } from '@/doc/editor/slots-contexts-doc';
import { StaticToolbarDoc } from '@/doc/editor/static-toolbar-doc';
import { StrikethroughDoc } from '@/doc/editor/strikethrough-doc';
import { SubscriptDoc } from '@/doc/editor/subscript-doc';
import { SuperscriptDoc } from '@/doc/editor/superscript-doc';
import { TableDoc } from '@/doc/editor/table-doc';
import { TextAlignDoc } from '@/doc/editor/text-align-doc';
import { UnderlineDoc } from '@/doc/editor/underline-doc';

@Component({
    template: `<app-doc
        docTitle="Angular Editor Component - Optimus UI"
        header="Editor"
        description="Editor is a rich text editor on its own document engine with a classic toolbar, Notion-style blocks, markdown input rules and a fully template-driven UI."
        [docs]="docs"
        [apiDocs]="['Editor']"
        [ptDocs]="ptComponent"
        themeDocs="editor"
    ></app-doc>`,
    standalone: true,
    imports: [AppDoc]
})
export class EditorDemo {
    docs = [
        { id: 'import', label: 'Import', component: ImportDoc },
        { id: 'migration', label: 'Migrating from p-editor', component: MigrationDoc },
        { id: 'basic', label: 'Basic', component: BasicDoc },
        { id: 'architecture', label: 'Architecture', component: ArchitectureDoc },
        { id: 'static-toolbar', label: 'Static Toolbar', component: StaticToolbarDoc },
        { id: 'context-toolbar', label: 'Context Toolbar', component: ContextToolbarDoc },
        { id: 'bold', label: 'Bold', component: BoldDoc },
        { id: 'italic', label: 'Italic', component: ItalicDoc },
        { id: 'underline', label: 'Underline', component: UnderlineDoc },
        { id: 'strikethrough', label: 'Strikethrough', component: StrikethroughDoc },
        { id: 'code', label: 'Code', component: CodeDoc },
        { id: 'subscript', label: 'Subscript', component: SubscriptDoc },
        { id: 'superscript', label: 'Superscript', component: SuperscriptDoc },
        { id: 'colors', label: 'Colors', component: ColorsDoc },
        { id: 'font', label: 'Font', component: FontDoc },
        { id: 'heading', label: 'Heading', component: HeadingDoc },
        { id: 'list', label: 'List', component: ListDoc },
        { id: 'blockquote', label: 'Blockquote', component: BlockquoteDoc },
        { id: 'code-block', label: 'Code Block', component: CodeBlockDoc },
        { id: 'horizontal-rule', label: 'Horizontal Rule', component: HorizontalRuleDoc },
        { id: 'text-align', label: 'Text Align', component: TextAlignDoc },
        { id: 'link', label: 'Link', component: LinkDoc },
        { id: 'image', label: 'Image', component: ImageDoc },
        { id: 'document', label: 'Document', component: DocumentDoc },
        { id: 'mention', label: 'Mention', component: MentionDoc },
        { id: 'table', label: 'Table', component: TableDoc },
        { id: 'block', label: 'Block Mode', component: BlockDoc },
        { id: 'block-menu', label: 'Block Menu', component: BlockMenuDoc },
        { id: 'slash-commands', label: 'Slash Commands', component: SlashCommandsDoc },
        { id: 'block-complete', label: 'Complete', component: BlockCompleteDoc },
        { id: 'markdown', label: 'Markdown', component: MarkdownDoc },
        { id: 'navigator', label: 'Navigator', component: NavigatorDoc },
        { id: 'history', label: 'Undo & Redo', component: HistoryDoc },
        { id: 'print', label: 'Print', component: PrintDoc },
        { id: 'events', label: 'Events & Output', component: EventsDoc },
        { id: 'controlled', label: 'Controlled & Uncontrolled', component: ControlledDoc },
        { id: 'forms', label: 'Forms', component: FormsDoc },
        { id: 'readonly', label: 'Readonly & Disabled', component: ReadonlyDoc },
        { id: 'plugins', label: 'Plugins', component: PluginsDoc },
        { id: 'plugin-uppercase', label: 'Uppercase Plugin', component: PluginUppercaseDoc },
        { id: 'plugin-typography', label: 'Typography Plugin', component: PluginTypographyDoc },
        { id: 'plugin-emoji', label: 'Emoji Plugin', component: PluginEmojiDoc },
        { id: 'plugin-character-count', label: 'Character Count Plugin', component: PluginCharacterCountDoc },
        { id: 'plugin-focus', label: 'Focus Plugin', component: PluginFocusDoc },
        { id: 'plugin-invisible-characters', label: 'Invisible Characters Plugin', component: PluginInvisibleCharactersDoc },
        { id: 'plugin-details', label: 'Details Plugin', component: PluginDetailsDoc },
        { id: 'slots-contexts', label: 'Slots & Contexts', component: SlotsContextsDoc },
        { id: 'data-attributes', label: 'Data Attributes', component: DataAttributesDoc },
        { id: 'security', label: 'Security', component: SecurityDoc },
        { id: 'accessibility', label: 'Accessibility', component: AccessibilityDoc }
    ];

    ptComponent = PTComponent;
}
