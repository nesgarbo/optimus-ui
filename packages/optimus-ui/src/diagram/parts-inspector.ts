import { NgTemplateOutlet } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, contentChild, Directive, forwardRef, inject, InjectionToken, input, TemplateRef, ViewEncapsulation, type Signal } from '@angular/core';
import type { DiagramAuthoringAction, DiagramCommandState, DiagramEditAvailability, DiagramReadonly, DiagramSceneNode } from '@openng/optimus-ui/types/diagram';
import { DIAGRAM_CONTEXT } from './context';

/** The payload of an inspector definition: the selection, its scene nodes, command states and the editors' methods. */
export interface DiagramInspectorContext {
    selectedIds: readonly string[];
    nodes: readonly DiagramReadonly<DiagramSceneNode>[];
    commands: readonly DiagramCommandState[];
    execute: (id: string) => unknown;
    availability: (action: DiagramAuthoringAction) => DiagramEditAvailability;
    apply: (action: DiagramAuthoringAction) => unknown;
}

export interface DiagramInspectorTemplateContext extends DiagramInspectorContext {
    $implicit: DiagramInspectorContext;
    context: DiagramInspectorContext;
}

/** The same contract as signals, for a component that injects it. */
export interface DiagramInspectorPartContext {
    readonly selectedIds: Signal<readonly string[]>;
    readonly nodes: Signal<readonly DiagramReadonly<DiagramSceneNode>[]>;
    readonly commands: Signal<readonly DiagramCommandState[]>;
    readonly execute: (id: string) => unknown;
    readonly availability: (action: DiagramAuthoringAction) => DiagramEditAvailability;
    readonly apply: (action: DiagramAuthoringAction) => unknown;
}

/** The context of the nearest `p-diagram-inspector`. Injecting it outside one throws. */
export const DIAGRAM_INSPECTOR_CONTEXT = new InjectionToken<DiagramInspectorPartContext>('DIAGRAM_INSPECTOR_CONTEXT');

/** The content of a `p-diagram-inspector`. Use it as `*pDiagramInspectorDef="let inspector"`, on a component too. */
@Directive({ selector: '[pDiagramInspectorDef]', standalone: true })
export class DiagramInspectorDef {
    readonly template = inject<TemplateRef<DiagramInspectorTemplateContext>>(TemplateRef);

    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    static ngTemplateContextGuard(_dir: DiagramInspectorDef, _context: unknown): _context is DiagramInspectorTemplateContext {
        return true;
    }
}

/**
 * Hosts the controls for the current selection. Place it in any panel under the root; its definition receives the selection, the scene
 * nodes, the state of the commands and the methods that run an authoring action through the same policy as the canvas.
 *
 * @group Components
 */
@Component({
    selector: 'p-diagram-inspector',
    standalone: true,
    imports: [NgTemplateOutlet],
    template: `
        @if (definition(); as def) {
            <ng-container *ngTemplateOutlet="def.template; context: templateContext()" />
        }
        <ng-content />
    `,
    changeDetection: ChangeDetectionStrategy.OnPush,
    encapsulation: ViewEncapsulation.None,
    providers: [{ provide: DIAGRAM_INSPECTOR_CONTEXT, useFactory: (inspector: DiagramInspector) => inspector.partContext, deps: [forwardRef(() => DiagramInspector)] }],
    host: { class: 'p-diagram-inspector', 'data-scope': 'diagram', 'data-part': 'inspector' }
})
export class DiagramInspector {
    /**
     * The commands whose state the inspector lists. Empty means every command of the registry.
     * @group Props
     */
    readonly commandIds = input<readonly string[]>([]);

    private readonly ctx = inject(DIAGRAM_CONTEXT);
    protected readonly definition = contentChild(DiagramInspectorDef);

    private readonly selectedIds = computed(() => this.ctx.interaction().selectedIds);
    private readonly nodes = computed(() => {
        this.ctx.scene();

        const geometry = this.ctx.session().geometry;

        return this.selectedIds()
            .map((id) => geometry.nodes.get(id))
            .filter((n): n is DiagramSceneNode => !!n);
    });
    private readonly commands = computed(() => {
        this.ctx.interaction();
        this.ctx.model();

        const ids = this.commandIds();

        return this.ctx.session().commands.list(ids.length ? ids : undefined);
    });

    /** Whether an authoring action would be accepted now, without running it. */
    readonly availability = (action: DiagramAuthoringAction): DiagramEditAvailability => {
        const session = this.ctx.session();

        switch (action.editor) {
            case 'node':
                return session.availability(action.command, action.ids);
            case 'structure':
                return session.structure.availability(action.command);
            case 'connection':
                return session.connections.availability(action.command);
            case 'content':
                return session.content.availability(action.command);
            case 'history':
                return session.editor.historyAvailability(action.direction);
            case 'clipboard':
                return session.clipboard.availability(action.command, undefined, false);
            default:
                return { available: true, diagnostics: [] };
        }
    };

    /** Runs an authoring action through its editor. */
    readonly apply = (action: DiagramAuthoringAction): unknown => this.ctx.session().commands.executeAction(action);
    readonly execute = (id: string): unknown => this.ctx.session().commands.execute(id);

    /** @internal */
    readonly partContext: DiagramInspectorPartContext = { selectedIds: this.selectedIds, nodes: this.nodes, commands: this.commands, execute: this.execute, availability: this.availability, apply: this.apply };

    /** The inspector as one plain value, the way it is the context of a template definition. */
    readonly context = computed<DiagramInspectorContext>(() => ({ selectedIds: this.selectedIds(), nodes: this.nodes(), commands: this.commands(), execute: this.execute, availability: this.availability, apply: this.apply }));

    protected readonly templateContext = computed(() => ({ ...this.context(), $implicit: this.context(), context: this.context() }));
}
