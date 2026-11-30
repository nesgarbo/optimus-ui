/**
 * What the parts of a diagram share inside one root and one viewport. Nothing here is public API: the tokens and the registry exist so the
 * parts can find each other without importing each other.
 */
import { InjectionToken, signal, type Signal, type TemplateRef, type Type, type WritableSignal } from '@angular/core';
import type { DiagramConnectorStrokeScaling, DiagramPoint } from '@openng/optimus-ui/types/diagram';

interface Registration<T> {
    type: string | null;
    value: T;
}

/** A node body: a registered component wins over a template of the same type, and an exact type wins over the fallback. */
export type DiagramNodeContent = { kind: 'component'; component: Type<unknown> } | { kind: 'template'; template: TemplateRef<any> };

/** The registrations of one root: node bodies, port regions and the diagnostics content. Later registrations of a type win. */
export class DiagramRegistry {
    private readonly templates = signal<readonly Registration<TemplateRef<any>>[]>([]);
    private readonly components = signal<readonly Registration<Type<unknown>>[]>([]);
    private readonly ports = signal<readonly Registration<TemplateRef<any>>[]>([]);
    readonly diagnosticsTemplate: WritableSignal<TemplateRef<any> | null> = signal(null);

    private add<T>(list: WritableSignal<readonly Registration<T>[]>, type: string | null, value: T): () => void {
        const entry: Registration<T> = { type: type === '' ? null : type, value };

        list.update((current) => [...current, entry]);

        return () => list.update((current) => current.filter((e) => e !== entry));
    }

    private find<T>(list: readonly Registration<T>[], type: string | null): T | undefined {
        for (let i = list.length - 1; i >= 0; i--) if (list[i].type === type) return list[i].value;

        return undefined;
    }

    registerNodeTemplate(type: string | null, template: TemplateRef<any>): () => void {
        return this.add(this.templates, type, template);
    }

    registerNodeComponent(type: string, component: Type<unknown>): () => void {
        return this.add(this.components, type, component);
    }

    registerPortsTemplate(type: string | null, template: TemplateRef<any>): () => void {
        return this.add(this.ports, type, template);
    }

    /** Reactive: reads the registrations as signals. */
    resolveNode(type: string, exactOnly = false): DiagramNodeContent | null {
        const component = this.find(this.components(), type);

        if (component) return { kind: 'component', component };

        const template = this.find(this.templates(), type) ?? (exactOnly ? undefined : this.find(this.templates(), null));

        return template ? { kind: 'template', template } : null;
    }

    resolvePorts(type: string): TemplateRef<any> | null {
        return this.find(this.ports(), type) ?? this.find(this.ports(), null) ?? null;
    }

    /** Whether a template or component exists for the node type, without deciding which one wins. */
    hasNodeContent(type: string): boolean {
        return this.resolveNode(type) !== null;
    }
}

export const DIAGRAM_REGISTRY = new InjectionToken<DiagramRegistry>('DIAGRAM_REGISTRY');

/** The root-scoped owner of the transient overlays: one context menu and one tooltip. */
export class DiagramOverlayHost {
    /** Where the context menu is asked to open, in client coordinates, and what to give focus back to. */
    readonly menuRequest = signal<{ x: number; y: number; invoker: HTMLElement; serial: number } | null>(null);
    readonly tooltip = signal<{ text: string; anchor: HTMLElement } | null>(null);
    /** The ID of the mounted tooltip renderer, so its triggers can describe themselves with it. */
    readonly tooltipId = signal<string | null>(null);
    /** How many context menu parts are mounted, so the viewport knows whether to prevent the browser menu. */
    readonly menus = signal(0);
    private serial = 0;

    openMenu(x: number, y: number, invoker: HTMLElement): boolean {
        if (!this.menus()) return false;

        this.tooltip.set(null);
        this.menuRequest.set({ x, y, invoker, serial: ++this.serial });

        return true;
    }

    closeMenu(): void {
        this.menuRequest.set(null);
    }
}

export const DIAGRAM_OVERLAYS = new InjectionToken<DiagramOverlayHost>('DIAGRAM_OVERLAYS');

/** What a node, connector or label needs from the viewport that mounts it. */
export interface DiagramViewportHost {
    readonly uid: string;
    readonly zoom: Signal<number>;
    readonly strokeScaling: Signal<DiagramConnectorStrokeScaling>;
    readonly measureNodes: Signal<boolean>;
    /** The nodes that expose their ports: selected, focused or under the pointer. */
    readonly exposedNodeIds: Signal<ReadonlySet<string>>;
    readonly connecting: Signal<boolean>;
    readonly selectedIds: Signal<ReadonlySet<string>>;
    readonly focusedId: Signal<string | null>;
    readonly selectedLabel: Signal<{ ownerId: string; labelId: string } | null>;
    readonly editingLabel: WritableSignal<{ ownerId: string; labelId: string } | null>;
    /** Bumped when an edit policy changes, so a part can recheck what it may do. */
    readonly policyVersion: Signal<number>;
    /** The pass-through of a part. */
    ptm(name: string): any;
    /** Viewport-local point of a client point, for the parts that react to the pointer. */
    localPoint(clientX: number, clientY: number): DiagramPoint;
    /** Gives the focus back to the viewport. */
    focusViewport(): void;
}

export const DIAGRAM_VIEWPORT = new InjectionToken<DiagramViewportHost>('DIAGRAM_VIEWPORT');

/** Everything with this attribute keeps its own pointer, wheel and keyboard events. */
export const INTERACTIVE_SELECTOR = '[data-diagram-interactive], input, textarea, select, button, a[href], [contenteditable=""], [contenteditable="true"], [role="button"], [role="menuitem"], [role="textbox"], [role="combobox"], [role="slider"]';

/** The controls of the runtime itself: they are interactive, but the viewport routes their pointer input. */
export const RUNTIME_CONTROL_SELECTOR = '[data-diagram-handle], [data-connection-handle], [data-connection-port], [data-diagram-port]';
