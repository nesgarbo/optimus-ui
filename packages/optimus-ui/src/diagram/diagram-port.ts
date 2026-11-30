import { booleanAttribute, Directive, effect, ElementRef, inject, input, type OnDestroy } from '@angular/core';
import { DIAGRAM_CONTEXT } from './context';
import { activatePortKey, DIAGRAM_NODE_INTERNAL, DIAGRAM_PORTS_REGION } from './diagram-node';

/**
 * Marks an element of a node as the anchor of one of its saved ports. The element's center is measured as the port position. Inside
 * `*pDiagramNodePortsDef` the same element also owns the connection gesture and replaces the built-in control of that port.
 *
 * @group Components
 */
@Directive({
    selector: '[pDiagramPort]',
    standalone: true,
    host: {
        '[attr.data-diagram-port]': 'pDiagramPort()',
        '[attr.data-connection-port]': 'region ? pDiagramPort() : null',
        '[attr.data-connection-node]': 'region ? node?.nodeId : null',
        '[attr.aria-disabled]': 'region && disabled() ? "true" : null',
        '[attr.disabled]': 'region && disabled() && native ? "" : null',
        '(keydown)': 'onKey($event)'
    }
})
export class DiagramPort implements OnDestroy {
    /**
     * The ID of a port in the record of the node this element sits in.
     * @group Props
     */
    readonly pDiagramPort = input.required<string>();
    /**
     * Excludes this endpoint from pointer, proximity and keyboard acquisition.
     * @group Props
     */
    readonly disabled = input(false, { transform: booleanAttribute });

    private readonly ctx = inject(DIAGRAM_CONTEXT);
    /** @internal */
    readonly node = inject(DIAGRAM_NODE_INTERNAL, { optional: true });
    /** @internal */
    readonly region = inject(DIAGRAM_PORTS_REGION, { optional: true }) ?? false;
    private readonly element = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
    /** @internal */
    readonly native = this.element instanceof HTMLButtonElement;
    private observer: MutationObserver | null = null;

    constructor() {
        // A host that is not a native button still takes the focus and presses like one, unless the author says otherwise.
        if (this.region && !this.native) {
            if (!this.element.hasAttribute('role')) this.element.setAttribute('role', 'button');

            if (!this.element.hasAttribute('tabindex')) this.element.setAttribute('tabindex', '0');
        }

        effect((onCleanup) => {
            const id = this.pDiagramPort();
            const node = this.node;

            if (!node) return;

            node.ports.set(id, this.element);
            node.remeasure();

            // Where the control sits can change without it resizing, so style and class changes ask for a new read.
            if (typeof MutationObserver !== 'undefined') {
                this.observer?.disconnect();
                this.observer = new MutationObserver(() => node.remeasure());
                this.observer.observe(this.element, { attributes: true, attributeFilter: ['style', 'class'] });
            }

            onCleanup(() => {
                if (node.ports.get(id) === this.element) node.ports.delete(id);

                node.remeasure();
            });
        });
    }

    ngOnDestroy(): void {
        this.observer?.disconnect();
    }

    protected onKey(event: KeyboardEvent): void {
        if (!this.region || this.disabled() || !this.node) return;

        activatePortKey(event, this.ctx.session(), this.node.nodeId, this.pDiagramPort());
    }
}
