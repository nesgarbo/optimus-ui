import { Directive, effect, inject, input, signal, untracked, DestroyRef } from '@angular/core';
import type { DiagramLayoutExecutor, DiagramLayoutOptions, DiagramLayoutProvider, DiagramLayoutState } from '@openng/optimus-ui/types/diagram';
import { DiagramLayoutController } from './core/layout-controller';
import { executeDiagramLayout } from './core/layout-execute';
import { layeredDiagramLayout } from './core/layout-layered';
import { DiagramRoot } from './diagram-root';

const IDLE: DiagramLayoutState = { status: 'idle', diagnostics: [] };

/**
 * Optional layout controller attached to a `p-diagram-root`. Base editor imports never load it. The `[diagramLayout]` binding is the
 * options object; the provider instance comes from `[provider]`. Mounting the directive does not arrange the graph: call `run()`.
 *
 * @group Components
 */
@Directive({
    selector: 'p-diagram-root[diagramLayout]',
    exportAs: 'diagramLayout',
    standalone: true
})
export class DiagramLayout {
    private readonly root = inject(DiagramRoot, { host: true });

    /**
     * The layout options captured by each job. Replace the value when settings change.
     * @group Props
     */
    readonly diagramLayout = input<DiagramLayoutOptions>({});

    /**
     * The provider that computes the positions.
     * @group Props
     */
    readonly provider = input<DiagramLayoutProvider>(layeredDiagramLayout);

    /**
     * The executor that runs the provider; cooperative main-thread execution by default.
     * @group Props
     */
    readonly executor = input<DiagramLayoutExecutor>(executeDiagramLayout);

    /** The state of the owned controller. */
    readonly state = signal<DiagramLayoutState>(IDLE);

    private controller: DiagramLayoutController | undefined;
    private lastInputs: { options: DiagramLayoutOptions; provider: DiagramLayoutProvider } | undefined;

    constructor() {
        // The controller follows the store, the session and the executor; replacing any of them disposes the old one.
        effect((onCleanup) => {
            const store = this.root.store();
            const session = this.root.session();
            const executor = this.executor();
            const controller = new DiagramLayoutController(store, session, executor);
            const off = controller.subscribe(() => this.state.set(controller.getSnapshot()));

            untracked(() => {
                this.controller = controller;
                this.state.set(controller.getSnapshot());
            });

            onCleanup(() => {
                off();
                controller.dispose();

                if (this.controller === controller) this.controller = undefined;
            });
        });

        // A change of options or provider invalidates a running job.
        effect(() => {
            const options = this.diagramLayout();
            const provider = this.provider();

            untracked(() => {
                const previous = this.lastInputs;

                this.lastInputs = { options, provider };

                if (previous && (previous.options !== options || previous.provider !== provider)) this.controller?.cancel('The layout options or provider changed while the layout was running.', 'stale');
            });
        });

        inject(DestroyRef).onDestroy(() => {
            this.controller?.dispose();
            this.controller = undefined;
        });
    }

    /** Starts a layout job with the current options and provider. Resolves with the final state, or `undefined` before the owner effect has run. */
    run(): Promise<DiagramLayoutState> | undefined {
        return this.controller?.start(this.diagramLayout(), this.provider());
    }

    /** Cancels the computation currently owned by the directive; a no-op when no job is active. */
    cancel(): void {
        this.controller?.cancel();
    }
}
