import { computed, inject, Injectable, signal } from '@angular/core';
import type { DiagramCommandExecutionResult, DiagramCommandState, DiagramConnectionPathType, DiagramSessionTool } from '@openng/optimus-ui/types/diagram';
import { DIAGRAM_CONTEXT } from '../context';
import type { DiagramDrawingOption, DiagramDrawingSpec, DiagramPathChoice, DiagramPendingCommand } from './ui-types';

/** The path types a new connector can take. The labels are English defaults; the parts translate them with their own texts. */
export const DIAGRAM_PATH_TYPES: readonly DiagramPathChoice[] = Object.freeze([
    { label: 'Straight', value: 'straight' },
    { label: 'Polyline', value: 'polyline' },
    { label: 'Orthogonal', value: 'orthogonal' },
    { label: 'Curve', value: 'bezier' }
] as const);

const CLIPBOARD_COMMANDS: ReadonlySet<string> = new Set(['copy', 'cut', 'paste']);
const IN_FLIGHT: ReadonlySet<string> = new Set(['reading', 'writing', 'pending']);

/**
 * Root-scoped command outcomes and drawing preferences shared by the toolbar controls. It reads the session through `DIAGRAM_CONTEXT`
 * and runs every action through the command registry, so a button and a shortcut share one availability and one result.
 *
 * Provide it in the root (or in a part that groups controls) so the controls placed under it share one instance; a control that finds
 * none creates its own.
 */
@Injectable()
export class DiagramToolbarModel {
    private readonly diagram = inject(DIAGRAM_CONTEXT);
    private readonly feedbackState = signal('');
    private readonly pendingState = signal<(DiagramPendingCommand & { model: unknown }) | null>(null);
    private readonly drawingState = signal<DiagramDrawingSpec | null>(null);

    /** The outcome of the last command that was refused, or an empty text. */
    readonly feedback = this.feedbackState.asReadonly();
    /** The command that is waiting for an approval or an asynchronous transport, until the model moves on. */
    readonly pending = computed<DiagramPendingCommand | null>(() => {
        const pending = this.pendingState();

        return pending && pending.model === this.diagram.model() ? { id: pending.id, label: pending.label } : null;
    });
    /** What the Draw tool creates. */
    readonly drawingSpec = this.drawingState.asReadonly();
    readonly drawType = computed(() => this.drawingState()?.type ?? null);
    readonly activeTool = computed<DiagramSessionTool>(() => this.diagram.interaction().activeTool);
    readonly connectionType = computed<DiagramConnectionPathType>(() => this.diagram.interaction().connectionType);
    readonly selectedCount = computed(() => this.diagram.interaction().selectedIds.length);
    readonly zoom = computed(() => this.diagram.interaction().viewport.zoom);
    readonly pathTypes: readonly DiagramPathChoice[] = DIAGRAM_PATH_TYPES;

    /** The state of a command (label, availability and the reason when it is not), live: a template that calls it follows the session. */
    state(id: string): DiagramCommandState {
        // The reads make the caller depend on what changes availability.
        this.diagram.interaction();
        this.diagram.model();
        this.diagram.geometryVersion();

        return this.diagram.session().commands.state(id);
    }

    /** Runs a command and reports the outcome in `feedback` and `pending`. */
    readonly run = (id: string): DiagramCommandExecutionResult => {
        const state = this.state(id);
        const result = this.diagram.session().commands.execute(id);

        this.report(state, result);

        return result;
    };

    /** Chooses the active tool. `draw` needs a drawing spec first; without one the tool does not change. */
    setTool(tool: DiagramSessionTool): void {
        if (tool === 'draw') {
            if (!this.drawingState()) return;

            this.diagram.session().setDrawingTool(this.drawingState());

            return;
        }

        this.run(tool);
    }

    /** Sets the path type of the connectors that are created from now on. */
    setConnectionType(type: DiagramConnectionPathType): void {
        this.diagram.setConnectionType(type);
    }

    /** Chooses what the Draw tool creates; `null` returns to Select. */
    setDrawing(spec: DiagramDrawingSpec | null): void {
        this.drawingState.set(spec);
        this.feedbackState.set('');
        this.diagram.session().setDrawingTool(spec);
    }

    /** Reconcile changed caller options without restarting an inactive tool. */
    reconcileDrawingOptions(options: readonly DiagramDrawingOption[]): void {
        const current = this.drawingState();

        if (!current) return;

        const next = options.find((option) => option.spec.type === current.type);

        if (!next) {
            this.drawingState.set(null);

            if (this.diagram.session().getSnapshot().activeTool === 'draw') this.diagram.session().setTool('select');

            return;
        }

        if (next.spec !== current) this.drawingState.set(next.spec);
    }

    private report(state: DiagramCommandState, result: DiagramCommandExecutionResult): void {
        if (result.status === 'rejected' || result.status === 'stale') {
            this.pendingState.set(null);
            this.feedbackState.set(result.diagnostics[0]?.message || state.reason || state.label);

            return;
        }

        this.feedbackState.set('');
        this.pendingState.set(result.status === 'pending' ? { id: state.id, label: state.label, model: this.diagram.model() } : null);

        if (result.status === 'pending' && CLIPBOARD_COMMANDS.has(state.id)) this.followClipboard();
    }

    /** The clipboard transport is asynchronous: the command is pending until the controller settles. */
    private followClipboard(): void {
        const clipboard = this.diagram.session().clipboard;
        const settle = (): boolean => {
            const snapshot = clipboard.getSnapshot();

            if (IN_FLIGHT.has(snapshot.status)) return false;

            this.pendingState.set(null);

            if (snapshot.status === 'rejected') this.feedbackState.set(snapshot.diagnostics[0]?.message ?? '');

            return true;
        };

        if (settle()) return;

        const off = clipboard.subscribe(() => {
            if (settle()) off();
        });
    }
}

/** The toolbar model of the root, or a model of the caller's own when the root provides none. Call it where `inject` is allowed. */
export function injectDiagramToolbarModel(): DiagramToolbarModel {
    return inject(DiagramToolbarModel, { optional: true }) ?? new DiagramToolbarModel();
}
