/**
 * Template and component definitions an application places under a root: node bodies, port regions and the diagnostics content. They only
 * register with the root; the viewport decides when to mount them.
 */
import { Directive, effect, inject, input, TemplateRef, type Type } from '@angular/core';
import type { DiagramDiagnostic, DiagramReadonly } from '@openng/optimus-ui/types/diagram';
import type { DiagramNodePortView } from '@openng/optimus-ui/types/diagram';
import type { DiagramNodeSlotProps, DiagramNodeTemplateContext } from './context';
import { DIAGRAM_REGISTRY } from './diagram-internal';

/** The context of a ports definition: the node slot props plus the saved ports with their configured node-local positions. */
export interface DiagramNodePortsSlotProps extends DiagramNodeSlotProps {
    ports: readonly DiagramNodePortView[];
}

export interface DiagramNodePortsTemplateContext extends DiagramNodePortsSlotProps {
    $implicit: DiagramNodePortsSlotProps;
    context: DiagramNodePortsSlotProps;
}

export interface DiagramDiagnosticsContext {
    diagnostics: readonly DiagramReadonly<DiagramDiagnostic>[];
}

export interface DiagramDiagnosticsTemplateContext extends DiagramDiagnosticsContext {
    $implicit: DiagramDiagnosticsContext;
    context: DiagramDiagnosticsContext;
}

/**
 * Registers the content of the nodes of one type (or, without a type, the fallback) under the root. Use it as `*pDiagramNodeDef="'task'; let node = node"`.
 * An exact type wins over the fallback and a later registration of a type wins over an earlier one.
 * @group Components
 */
@Directive({ selector: '[pDiagramNodeDef]', standalone: true })
export class DiagramNodeDef {
    /**
     * The node type. Omit it for the fallback content.
     * @group Props
     */
    readonly pDiagramNodeDef = input<string | null | undefined>(null);

    private readonly registry = inject(DIAGRAM_REGISTRY);
    private readonly template = inject<TemplateRef<DiagramNodeTemplateContext>>(TemplateRef);

    constructor() {
        effect((onCleanup) => {
            const remove = this.registry.registerNodeTemplate(this.pDiagramNodeDef() ?? null, this.template);

            onCleanup(remove);
        });
    }

    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    static ngTemplateContextGuard(_dir: DiagramNodeDef, _context: unknown): _context is DiagramNodeTemplateContext {
        return true;
    }
}

/**
 * Registers a component class as the body of the nodes of a type. The component is created in the node's injector and can inject `DIAGRAM_NODE_CONTEXT`.
 * @group Components
 */
@Directive({ selector: '[pDiagramNodeComponent]', standalone: true })
export class DiagramNodeComponentDef {
    /**
     * The component class that draws the body of the nodes of `nodeType`.
     * @group Props
     */
    readonly pDiagramNodeComponent = input.required<Type<unknown>>();
    /**
     * The node type the component draws.
     * @group Props
     */
    readonly nodeType = input.required<string>();

    private readonly registry = inject(DIAGRAM_REGISTRY);

    constructor() {
        effect((onCleanup) => {
            const remove = this.registry.registerNodeComponent(this.nodeType(), this.pDiagramNodeComponent());

            onCleanup(remove);
        });
    }
}

/**
 * Registers a region of port controls beside the clipped body of the nodes of a type. It replaces the built-in port dots.
 * @group Components
 */
@Directive({ selector: '[pDiagramNodePortsDef]', standalone: true })
export class DiagramNodePortsDef {
    /**
     * The node type. Null or an empty string selects the fallback.
     * @group Props
     */
    readonly pDiagramNodePortsDef = input<string | null | undefined>(null);

    private readonly registry = inject(DIAGRAM_REGISTRY);
    private readonly template = inject<TemplateRef<DiagramNodePortsTemplateContext>>(TemplateRef);

    constructor() {
        effect((onCleanup) => {
            const remove = this.registry.registerPortsTemplate(this.pDiagramNodePortsDef() || null, this.template);

            onCleanup(remove);
        });
    }

    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    static ngTemplateContextGuard(_dir: DiagramNodePortsDef, _context: unknown): _context is DiagramNodePortsTemplateContext {
        return true;
    }
}

/** Replaces the content of the alert the root shows while the scene has diagnostics. The root wraps it in the alert, so add no other alert inside. */
@Directive({ selector: '[pDiagramDiagnosticsDef]', standalone: true })
export class DiagramDiagnosticsDef {
    readonly template = inject<TemplateRef<DiagramDiagnosticsTemplateContext>>(TemplateRef);

    private readonly registry = inject(DIAGRAM_REGISTRY);

    constructor() {
        effect((onCleanup) => {
            this.registry.diagnosticsTemplate.set(this.template);

            onCleanup(() => this.registry.diagnosticsTemplate.set(null));
        });
    }

    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    static ngTemplateContextGuard(_dir: DiagramDiagnosticsDef, _context: unknown): _context is DiagramDiagnosticsTemplateContext {
        return true;
    }
}
