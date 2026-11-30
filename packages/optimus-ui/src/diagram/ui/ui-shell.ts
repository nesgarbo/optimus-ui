import { booleanAttribute, ChangeDetectionStrategy, Component, computed, input, model, ViewEncapsulation } from '@angular/core';
import { ButtonModule } from '@openng/optimus-ui/button';
import { Tooltip } from '@openng/optimus-ui/tooltip';
import { DiagramUIPart } from './ui-base';
import { DiagramUIStyle } from './style/diagramuistyle';

let nextId = 0;

/**
 * The editor shell: a grid that places the parts you supply into named regions. It is projection only: it creates no root, workspace,
 * palette or notation provider, so put it under a root.
 *
 * Regions: `diagramEditorToolbar` (`p-diagram-toolbar-ui`), `diagramEditorUtilities` (`p-diagram-persistence-ui`, `p-diagram-output-ui`),
 * `diagramEditorStatus` (`p-diagram-workspace-ui`, `p-diagram-status-ui`), `diagramEditorStart` (`p-diagram-palette-ui`), `diagramEditorCanvas`
 * (`p-diagram-canvas-ui`) and `diagramEditorEnd` (`p-diagram-inspector-ui`). Mark a custom part with the attribute of its region.
 * @group Components
 */
@Component({
    selector: 'p-diagram-editor-ui',
    exportAs: 'pDiagramEditorUI',
    standalone: true,
    template: `
        <div class="p-diagram-editor-grid">
            <ng-content select="[diagramEditorToolbar], p-diagram-toolbar-ui" />
            <div class="p-diagram-editor-utilities"><ng-content select="[diagramEditorUtilities], p-diagram-persistence-ui, p-diagram-output-ui" /></div>
            <ng-content select="[diagramEditorStatus], p-diagram-workspace-ui, p-diagram-status-ui" />
            <ng-content select="[diagramEditorStart], p-diagram-palette-ui" />
            <ng-content select="[diagramEditorCanvas], p-diagram-canvas-ui" />
            <ng-content select="[diagramEditorEnd], p-diagram-inspector-ui" />
        </div>
    `,
    changeDetection: ChangeDetectionStrategy.OnPush,
    encapsulation: ViewEncapsulation.None,
    providers: [DiagramUIStyle],
    host: { class: 'p-diagram-editor-ui', 'data-scope': 'diagramui', 'data-part': 'editor', '[attr.data-density]': 'density()', '[attr.dir]': 'dir()' }
})
export class DiagramEditorUI extends DiagramUIPart {
    /**
     * Spacing of the shell and its controls.
     * @group Props
     */
    readonly density = input<'comfortable' | 'compact'>('comfortable');
    /**
     * Layout direction of the shell. The saved geometry is not mirrored.
     * @group Props
     */
    readonly dir = input<'ltr' | 'rtl'>('ltr');
}

/**
 * A panel of the editor shell with a title, an actions region (`[diagramSidebarActions]`) and optional collapse. A collapsible panel
 * reserves no grid track: closed, only its icon stays at the canvas edge; open, it overlays the canvas. Collapsing hides the content with
 * `hidden`, so what is mounted inside keeps its state.
 * @group Components
 */
@Component({
    selector: 'p-diagram-sidebar-ui',
    exportAs: 'pDiagramSidebarUI',
    standalone: true,
    imports: [ButtonModule, Tooltip],
    template: `
        @if (collapsible()) {
            <p-button
                class="p-diagram-sidebar-toggle"
                severity="secondary"
                size="small"
                [text]="true"
                [icon]="icon()"
                [ariaLabel]="toggleLabel()"
                [pTooltip]="toggleLabel()"
                tooltipPosition="bottom"
                [attr.aria-expanded]="!collapsed()"
                [attr.aria-controls]="panelId"
                (onClick)="toggle()"
            />
        }
        <section class="p-diagram-sidebar-panel" [id]="panelId" [attr.aria-label]="title()" [hidden]="collapsed()">
            <header class="p-diagram-sidebar-header">
                <h2 class="p-diagram-sidebar-title">{{ title() }}</h2>
                <div class="p-diagram-sidebar-actions"><ng-content select="[diagramSidebarActions]" /></div>
            </header>
            <div class="p-diagram-sidebar-body"><ng-content /></div>
        </section>
    `,
    changeDetection: ChangeDetectionStrategy.OnPush,
    encapsulation: ViewEncapsulation.None,
    providers: [DiagramUIStyle],
    host: {
        class: 'p-diagram-sidebar-ui',
        'data-scope': 'diagramui',
        'data-part': 'sidebar',
        '[attr.data-collapsible]': 'collapsible() ? "" : null',
        '[attr.data-collapsed]': 'collapsed() ? "" : null'
    }
})
export class DiagramSidebarUI extends DiagramUIPart {
    /**
     * The heading of the panel.
     * @group Props
     */
    readonly title = input.required<string>();
    /**
     * Whether the panel can be collapsed to an icon at the canvas edge.
     * @group Props
     */
    readonly collapsible = input(false, { transform: booleanAttribute });
    /**
     * Whether the panel is collapsed. Supports `[(collapsed)]`.
     * @group Props
     */
    readonly collapsed = model(false);

    protected readonly panelId = `p-diagram-sidebar-${++nextId}`;
    private readonly end = computed(() => (this.el.nativeElement as HTMLElement).hasAttribute('diagramEditorEnd'));

    protected readonly icon = computed(() => (this.end() ? (this.collapsed() ? 'pi pi-angle-left' : 'pi pi-angle-right') : this.collapsed() ? 'pi pi-angle-right' : 'pi pi-angle-left'));
    protected readonly toggleLabel = computed(() => this.fill(this.collapsed() ? this.t().expandPanel : this.t().collapsePanel, { title: this.title() }));

    toggle(): void {
        this.collapsed.update((value) => !value);
    }
}

/**
 * The canvas region: projected content (the viewport) and a caption. Pass an empty `hint` when the guidance is placed elsewhere.
 * @group Components
 */
@Component({
    selector: 'p-diagram-canvas-ui',
    exportAs: 'pDiagramCanvasUI',
    standalone: true,
    template: `
        <ng-content />
        @if (hint() ?? t().canvasHint; as text) {
            <p class="p-diagram-canvas-hint">{{ text }}</p>
        }
    `,
    changeDetection: ChangeDetectionStrategy.OnPush,
    encapsulation: ViewEncapsulation.None,
    providers: [DiagramUIStyle],
    host: { class: 'p-diagram-canvas-ui', 'data-scope': 'diagramui', 'data-part': 'canvas' }
})
export class DiagramCanvasUI extends DiagramUIPart {
    /**
     * The caption below the drawing; empty omits it.
     * @group Props
     */
    readonly hint = input<string | undefined>(undefined);
}
