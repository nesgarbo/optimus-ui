/**
 * The command registry: one policy-aware action contract for buttons, shortcuts and overlays. A definition resolves, against the current
 * selection, to an authoring action that routes through an existing editor; there is no parallel store-mutation path. Availability is a
 * current assessment and `execute` checks again.
 *
 * @module diagram/core/commands
 */
import type {
    DiagramAuthoringAction,
    DiagramClipboardController,
    DiagramCommandContext,
    DiagramCommandDefinition,
    DiagramCommandExecutionResult,
    DiagramCommandRegistry,
    DiagramCommandState,
    DiagramConnectionEditor,
    DiagramConnectionState,
    DiagramContentEditor,
    DiagramEditAvailability,
    DiagramEditCommand,
    DiagramEditResult,
    DiagramEditor,
    DiagramKeyInput,
    DiagramModel,
    DiagramReadonly,
    DiagramStore,
    DiagramStructureEditor,
    DiagramTransactionResult
} from '@openng/optimus-ui/types/diagram';
import { createDiagramId } from './ids';
import { DEFAULT_COMMAND_SHORTCUTS, findShortcut, type CommandShortcut } from './shortcuts';
import { AVAILABLE, combineAvailability, denied, diag, reasonOf, resultOf } from './session-support';

export interface CommandRegistryDeps {
    store: DiagramStore;
    editor: DiagramEditor;
    clipboard: DiagramClipboardController;
    structure: DiagramStructureEditor;
    connections: DiagramConnectionEditor;
    content: DiagramContentEditor;
    getContext: () => DiagramCommandContext;
    nextId: (kind: string) => string;
    undo: () => DiagramTransactionResult;
    redo: () => DiagramTransactionResult;
    /** The view operations a `view` action drives. Each returns whether it changed anything. */
    view: {
        fit: () => boolean;
        fitSelection: () => boolean;
        zoomBy: (factor: number) => boolean;
        selectAll: () => boolean;
        setTool: (tool: 'select' | 'pan' | 'connect') => void;
    };
    /** The legacy `editingOptions.shortcuts`, which win over the registry mapping while the host leaves it alone. */
    legacyShortcuts: () => readonly { key: string; command?: boolean; shift?: boolean; alt?: boolean; action: { kind: string } }[] | undefined;
}

interface Registration {
    definition: DiagramCommandDefinition;
    builtin: boolean;
}

const edit = (command: DiagramEditCommand, ids?: readonly string[]): DiagramAuthoringAction => ({ editor: 'node', command, ids });

/** Built-in commands. Aliases keep both the documented short IDs and the descriptive ones. */
function builtins(deps: CommandRegistryDeps): DiagramCommandDefinition[] {
    const def = (id: string, label: string, resolve: DiagramCommandDefinition['resolve'], description = ''): DiagramCommandDefinition => ({ id, label, description, resolve });
    const out: DiagramCommandDefinition[] = [
        def('undo', 'Undo', () => ({ editor: 'history', direction: 'undo' }), 'Reverse the last change.'),
        def('redo', 'Redo', () => ({ editor: 'history', direction: 'redo' }), 'Replay the change that was undone.'),
        def('copy', 'Copy', () => ({ editor: 'clipboard', command: 'copy' })),
        def('cut', 'Cut', () => ({ editor: 'clipboard', command: 'cut' })),
        def('paste', 'Paste', () => ({ editor: 'clipboard', command: 'paste' })),
        def('duplicate', 'Duplicate', () => edit({ kind: 'duplicate' })),
        def('delete', 'Delete', () => edit({ kind: 'delete' })),
        def('rotate', 'Rotate 15 degrees', () => edit({ kind: 'rotate', degrees: 15 })),
        def('select-all', 'Select all', () => ({ editor: 'view', command: 'select-all' })),
        def('front', 'Bring to front', () => edit({ kind: 'order', direction: 'front' })),
        def('back', 'Send to back', () => edit({ kind: 'order', direction: 'back' })),
        def('forward', 'Bring forward', () => edit({ kind: 'order', direction: 'forward' })),
        def('backward', 'Send backward', () => edit({ kind: 'order', direction: 'backward' })),
        def('align-x', 'Align horizontal centers', () => edit({ kind: 'align', axis: 'x', edge: 'center' })),
        def('align-y', 'Align vertical centers', () => edit({ kind: 'align', axis: 'y', edge: 'center' })),
        def('align-left', 'Align left', () => edit({ kind: 'align', axis: 'x', edge: 'start' })),
        def('align-right', 'Align right', () => edit({ kind: 'align', axis: 'x', edge: 'end' })),
        def('align-top', 'Align top', () => edit({ kind: 'align', axis: 'y', edge: 'start' })),
        def('align-bottom', 'Align bottom', () => edit({ kind: 'align', axis: 'y', edge: 'end' })),
        def('align-center', 'Align horizontal centers', () => edit({ kind: 'align', axis: 'x', edge: 'center' })),
        def('align-middle', 'Align vertical centers', () => edit({ kind: 'align', axis: 'y', edge: 'center' })),
        def('distribute-x', 'Distribute horizontally', () => edit({ kind: 'distribute', axis: 'x' })),
        def('distribute-y', 'Distribute vertically', () => edit({ kind: 'distribute', axis: 'y' })),
        def('distribute-horizontal', 'Distribute horizontally', () => edit({ kind: 'distribute', axis: 'x' })),
        def('distribute-vertical', 'Distribute vertically', () => edit({ kind: 'distribute', axis: 'y' })),
        def('bring-to-front', 'Bring to front', () => edit({ kind: 'order', direction: 'front' })),
        def('send-to-back', 'Send to back', () => edit({ kind: 'order', direction: 'back' })),
        def('fit', 'Fit diagram', () => ({ editor: 'view', command: 'fit' })),
        def('fit-selection', 'Fit selection', () => ({ editor: 'view', command: 'fit-selection' })),
        def('zoom-in', 'Zoom in', () => ({ editor: 'view', command: 'zoom-in' })),
        def('zoom-out', 'Zoom out', () => ({ editor: 'view', command: 'zoom-out' })),
        def('select', 'Select tool', () => ({ editor: 'view', command: 'select' })),
        def('pan', 'Pan tool', () => ({ editor: 'view', command: 'pan' })),
        def('connect', 'Connect tool', () => ({ editor: 'view', command: 'connect' })),
        def('tool-select', 'Select tool', () => ({ editor: 'view', command: 'select' })),
        def('tool-pan', 'Pan tool', () => ({ editor: 'view', command: 'pan' })),
        def('tool-connect', 'Connect tool', () => ({ editor: 'view', command: 'connect' })),
        def(
            'group',
            'Group',
            (ctx) => {
                const model = deps.store.getSnapshot();
                const nodes = ctx.selectedIds.map((id) => model.nodes.find((n) => n.id === id)).filter((n): n is NonNullable<typeof n> => !!n);

                if (!nodes.length) return null;

                const used = new Set<string>([...model.nodes.map((n) => n.id), ...model.connectors.map((c) => c.id), ...model.layers.map((l) => l.id), ...model.pages.map((p) => p.id)]);
                const first = nodes[0];
                const group = { id: createDiagramId('group', used), pageId: first.pageId, layerId: first.layerId, type: 'group', bounds: { x: 0, y: 0, width: 0, height: 0 }, rotation: 0, ports: [], labels: [], container: {} } as never;

                // An empty parent is a real parent: the ungrouped placement of the first node decides it.
                if (first.parentId !== undefined) (group as { parentId?: string }).parentId = first.parentId;

                return { editor: 'structure', command: { kind: 'group', ids: nodes.map((n) => n.id), group } };
            },
            'Wrap the selected nodes in a container.'
        ),
        def(
            'ungroup',
            'Ungroup',
            (ctx) => {
                const model = deps.store.getSnapshot();
                const target = ctx.selectedIds.find((id) => model.nodes.some((n) => n.id === id && n.container));

                return target ? { editor: 'structure', command: { kind: 'ungroup', id: target } } : null;
            },
            'Release the children of the selected container.'
        )
    ];

    for (const arrow of ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight']) {
        for (const step of [1, 10]) {
            const delta = arrow === 'ArrowUp' ? { x: 0, y: -step } : arrow === 'ArrowDown' ? { x: 0, y: step } : arrow === 'ArrowLeft' ? { x: -step, y: 0 } : { x: step, y: 0 };

            out.push(def(`nudge-${arrow}-${step}`, `Move ${step}`, () => edit({ kind: 'move', delta }), `Move the selected nodes by ${step} world unit${step > 1 ? 's' : ''}.`));
        }
    }

    return out;
}

const fromConnectionState = (state: DiagramReadonly<DiagramConnectionState>, fallbackRevision: number): DiagramCommandExecutionResult => {
    const status =
        state.status === 'committed'
            ? 'committed'
            : state.status === 'pending-approval' || state.status === 'pending-store' || state.status === 'accepted'
              ? 'pending'
              : state.status === 'stale'
                ? 'stale'
                : state.status === 'cancelled'
                  ? 'cancelled'
                  : 'rejected';

    return { status, transactionId: state.result?.transactionId ?? state.request?.id ?? '', revision: state.result?.revision ?? fallbackRevision, diagnostics: state.diagnostics };
};

export function createDiagramCommandRegistry(deps: CommandRegistryDeps): DiagramCommandRegistry {
    const stacks = new Map<string, Registration[]>();
    let custom: readonly CommandShortcut[] | undefined;
    let disposed = false;

    for (const definition of builtins(deps)) stacks.set(definition.id, [{ definition, builtin: true }]);

    const active = (id: string): Registration | undefined => stacks.get(id)?.[stacks.get(id)!.length - 1];
    const contextNow = (): DiagramCommandContext => deps.getContext();

    const actionAvailability = (action: DiagramAuthoringAction): DiagramEditAvailability => {
        switch (action.editor) {
            case 'node':
                return deps.editor.availability(action.command, action.ids);
            case 'structure':
                return deps.structure.availability(action.command);
            case 'connection':
                return deps.connections.availability(action.command);
            case 'content':
                return deps.content.availability(action.command);
            case 'history':
                return deps.editor.historyAvailability(action.direction);
            case 'clipboard': {
                const base = deps.clipboard.availability(action.command, undefined, false);

                if (action.command === 'copy') return base;

                // Cut deletes and paste creates, so both answer to the editor's policy too.
                const model = deps.store.getSnapshot();
                const ctx = contextNow();
                const policy =
                    action.command === 'cut'
                        ? deps.editor.availability({ kind: 'delete' })
                        : (() => {
                              const layer = model.layers.find((l) => l.pageId === ctx.pageId && l.visible !== false && !l.locked);

                              return layer ? deps.editor.creationAvailability(layer.id) : denied(diag('invalid-reference', '/target', 'The page has no visible, unlocked layer to paste into.'));
                          })();

                return combineAvailability(base, policy);
            }
            case 'view':
                if (action.command === 'fit-selection' && !contextNow().selectedIds.length) return denied(diag('invalid-command', '/ids', 'Nothing is selected.'));

                if (action.command === 'connect' && deps.editor.readOnly) return denied(diag('invalid-command', '', 'The diagram is read-only.'));

                return AVAILABLE;
            default:
                return denied(diag('invalid-command', '/editor', 'The action is not known.'));
        }
    };

    const evaluate = (id: string): { state: DiagramCommandState; action: DiagramAuthoringAction | null } => {
        const registration = active(id);

        if (!registration) return { state: { id, label: id, description: '', reason: 'The command is not registered.', available: false, diagnostics: [diag('invalid-reference', '/id', 'The command is not registered.')] }, action: null };

        const d = registration.definition;
        const shortcut = custom
            ? (({ id: _id, ...key }) => key)(custom.find((s) => s.id === id) ?? ({ id } as CommandShortcut))
            : (d.shortcut ?? (({ id: _id, ...key }) => key)(DEFAULT_COMMAND_SHORTCUTS.find((s) => s.id === id) ?? ({ id } as CommandShortcut)));
        const hasKey = shortcut && typeof (shortcut as DiagramKeyInput).key === 'string';
        const base = { id, label: d.label, description: d.description ?? '', ...(hasKey ? { shortcut: shortcut as DiagramKeyInput } : {}) };

        if (disposed) return { state: { ...base, reason: 'The registry is disposed.', available: false, diagnostics: [diag('disposed', '', 'The registry is disposed.')] }, action: null };

        let action: DiagramAuthoringAction | null = null;

        try {
            action = d.resolve(contextNow());
        } catch {
            action = null;
        }

        if (!action) return { state: { ...base, reason: 'There is nothing to apply it to.', available: false, diagnostics: [diag('invalid-command', '/selection', 'There is nothing to apply it to.')] }, action: null };

        let availability = actionAvailability(action);

        // A definition can only narrow what the editor already allows.
        if (availability.available && d.availability) {
            try {
                availability = combineAvailability(availability, d.availability(contextNow()));
            } catch {
                availability = denied(diag('invalid-command', '', 'The command availability check failed.'));
            }
        }

        return { state: { ...base, reason: reasonOf(availability), available: availability.available, diagnostics: availability.diagnostics }, action };
    };

    const run = (action: DiagramAuthoringAction, commandId?: string): DiagramCommandExecutionResult => {
        const revision = deps.store.revision;
        const withId = (r: DiagramEditResult): DiagramCommandExecutionResult => (commandId ? { ...r, commandId } : r);
        const noop = () => withId(resultOf('noop', deps.nextId('view'), revision));
        const blocked = actionAvailability(action);

        if (!blocked.available) return withId(resultOf('rejected', deps.nextId('command'), revision, blocked.diagnostics));

        switch (action.editor) {
            case 'node':
                return withId(deps.editor.execute(action.command, action.ids));
            case 'structure':
                return withId(deps.structure.execute(action.command));
            case 'connection':
                return withId(fromConnectionState(deps.connections.execute(action.command), revision));
            case 'content': {
                const s = deps.content.execute(action.command);
                const status = s.status === 'committed' ? 'committed' : s.status === 'pending' ? 'pending' : s.status === 'stale' ? 'stale' : s.status === 'cancelled' ? 'cancelled' : 'rejected';

                return withId({ status, transactionId: s.result?.transactionId ?? deps.nextId('command'), revision: s.result?.revision ?? revision, diagnostics: s.diagnostics });
            }
            case 'history':
                return withId(action.direction === 'undo' ? deps.undo() : deps.redo());
            case 'clipboard': {
                // The transport is async; the result reports the start and the clipboard controller reports the settlement.
                void deps.clipboard.run(action.command).catch(() => undefined);

                return withId(resultOf('pending', deps.nextId('clipboard'), revision));
            }
            case 'view': {
                const v = deps.view;

                if (action.command === 'fit') v.fit();
                else if (action.command === 'fit-selection') v.fitSelection();
                else if (action.command === 'zoom-in') v.zoomBy(1.2);
                else if (action.command === 'zoom-out') v.zoomBy(1 / 1.2);
                else if (action.command === 'select-all') v.selectAll();
                else v.setTool(action.command);

                // A view change creates no model transaction.
                return noop();
            }
        }
    };

    const registry: DiagramCommandRegistry = {
        get context() {
            return contextNow();
        },

        register(definition, replace = false) {
            if (disposed) return () => undefined;

            if (!definition || typeof definition.id !== 'string' || !definition.id || typeof definition.resolve !== 'function') throw new TypeError('A command needs an ID and a resolve function.');

            const stack = stacks.get(definition.id) ?? [];

            if (stack.length && !replace) throw new Error(`The command "${definition.id}" is already registered.`);

            const registration: Registration = { definition, builtin: false };

            stacks.set(definition.id, [...stack, registration]);

            return () => {
                const current = stacks.get(definition.id);

                if (!current) return;

                // Out-of-order cleanup removes this registration only; the one below it becomes active again when it was on top.
                const rest = current.filter((r) => r !== registration);

                if (rest.length) stacks.set(definition.id, rest);
                else stacks.delete(definition.id);
            };
        },

        configureShortcuts(shortcuts) {
            custom = shortcuts ? shortcuts.map((s) => ({ ...s })) : undefined;
        },

        get hasCustomShortcuts() {
            return custom !== undefined;
        },

        state: (id) => evaluate(id).state,
        list: (ids) => (ids ?? [...stacks.keys()]).map((id) => evaluate(id).state),
        availability(id) {
            const { state } = evaluate(id);

            return { available: state.available, diagnostics: state.diagnostics };
        },

        execute(id) {
            const revision = deps.store.revision;
            const { state, action } = evaluate(id);

            if (!action || !state.available) return { status: 'rejected', transactionId: deps.nextId('command'), revision, diagnostics: state.diagnostics, commandId: id };

            return run(action, id);
        },

        executeAction: (action) => run(action),

        runShortcut(input) {
            if (disposed || !input || typeof input.key !== 'string') return false;

            // The legacy editor shortcuts only win while the registry mapping was not replaced.
            const legacy = deps.legacyShortcuts();

            if (legacy && !custom) {
                const hit = findShortcut(legacy, input);

                if (!hit) return false;

                const action = hit.action.kind === 'undo' || hit.action.kind === 'redo' ? ({ editor: 'history', direction: hit.action.kind } as const) : ({ editor: 'node', command: hit.action as DiagramEditCommand } as const);

                if (!actionAvailability(action).available) return false;

                run(action);

                return true;
            }

            let id: string | undefined;

            if (custom) id = findShortcut(custom, input)?.id;
            else {
                // A later registration is checked first, so an application override beats the definition it replaced.
                for (const stack of [...stacks.values()].reverse()) {
                    const top = stack[stack.length - 1];

                    if (top && !top.builtin && top.definition.shortcut && findShortcut([top.definition.shortcut], input)) {
                        id = top.definition.id;
                        break;
                    }
                }

                id ??= findShortcut(DEFAULT_COMMAND_SHORTCUTS, input)?.id;
            }

            if (!id) return false;

            const { state, action } = evaluate(id);

            if (!action || !state.available) return false;

            run(action, id);

            return true;
        },

        dispose() {
            disposed = true;
            stacks.clear();
        }
    };

    return registry;
}

export type { DiagramModel };
