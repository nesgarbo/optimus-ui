import { booleanAttribute, computed, DestroyRef, Directive, effect, inject, input, signal, untracked, type Signal } from '@angular/core';
import type { DiagramModel, DiagramReadonly, DiagramSession, DiagramStore } from '@openng/optimus-ui/types/diagram';
import { describeNotationOutcome, notationOutcomeResult, type DiagramNotationOutcome } from '../core/notation-support';
import { DiagramContextPart } from './ui-base';

/** A completeness warning of a notation: the record it is about and what is unfinished. */
export interface DiagramNotationWarning {
    id: string;
    message: string;
}

/**
 * The base of the semantic roots (`p-diagram-uml-root`, `p-diagram-er-root`, `p-diagram-activity-root`, `p-diagram-sequence-root`). A root is a
 * component placed inside `p-diagram-root`: it supplies the typed editor of its profile, the completeness warnings, a status line and a busy
 * flag to the controls inside it, and settles a pending proposal when the store or the session it was started in is replaced.
 */
@Directive({ standalone: true })
export abstract class DiagramNotationRootPart<E> extends DiagramContextPart {
    /**
     * Whether the root shows its own status line below its content. Turn it off when you show `status()` yourself.
     * @group Props
     */
    readonly showDefaultStatus = input(true, { transform: booleanAttribute });

    /** The wording of the first status line, for example `UML class authoring ready.` */
    protected abstract readonly readyText: string;

    protected abstract createEditor(store: DiagramStore, session: DiagramSession): E;

    protected abstract collectWarnings(model: DiagramReadonly<DiagramModel>): DiagramNotationWarning[];

    /** The typed editor of the profile for the current store and session. */
    readonly editor: Signal<E> = computed(() => this.createEditor(this.diagram.store(), this.diagram.session()));

    /** Completeness warnings: unfinished authoring that is valid, kept apart from errors. */
    readonly warnings: Signal<DiagramNotationWarning[]> = computed(() => this.collectWarnings(this.diagram.model()));

    /** The latest message about an edit. */
    readonly status = signal('');

    private readonly running = signal(false);
    private readonly pending = signal(false);

    /** True while an edit runs or while a proposal waits for its owner to settle it. */
    readonly busy = computed(() => this.running() || this.pending());

    private readonly destroyRef = inject(DestroyRef);

    constructor() {
        super();

        // A new store or session starts a fresh scope: whatever was pending belongs to the old one.
        effect((onCleanup) => {
            const session = this.diagram.session();

            untracked(() => {
                this.pending.set(false);
                this.status.set(this.readyText);
            });

            const stop = session.connections.subscribe((state) => {
                const waiting = state.status === 'pending-approval' || state.status === 'pending-store';

                if (this.pending() && !waiting) this.status.set(describeNotationOutcome({ ...state } as DiagramNotationOutcome));

                this.pending.set(waiting);
            });

            onCleanup(stop);
        });

        this.destroyRef.onDestroy(() => this.pending.set(false));
    }

    /**
     * Runs one semantic edit and reports its outcome in `status`. The editor commits it as a whole or rejects it as a whole; a rejection leaves
     * the saved model unchanged. A proposal that waits for approval keeps the root `busy` until it is settled.
     */
    run(action: (editor: E) => DiagramNotationOutcome | void): void {
        if (this.running()) return;

        this.running.set(true);

        try {
            const outcome = action(this.editor()) ?? undefined;
            const waiting = outcome && 'status' in outcome && (outcome.status === 'pending-approval' || outcome.status === 'pending-store');

            this.status.set(describeNotationOutcome(outcome as DiagramNotationOutcome | undefined));

            if (waiting) this.pending.set(true);
            else if (notationOutcomeResult(outcome as DiagramNotationOutcome | undefined)?.status === 'pending') this.pending.set(true);
        } catch (error) {
            this.status.set(`Rejected: ${error instanceof Error ? error.message : 'the edit failed.'}`);
        } finally {
            this.running.set(false);
        }
    }

    /** The status text and the warning count, for the default status line. @internal */
    protected readonly summary = computed(() => {
        const count = this.warnings().length;

        return `${this.status()} · ${count} completeness warning${count === 1 ? '' : 's'}`;
    });
}
