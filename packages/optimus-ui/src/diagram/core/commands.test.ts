import { describe, expect, it, vi } from 'vitest';
import type { DiagramClipboardTransport, DiagramCommandDefinition } from '@openng/optimus-ui/types/diagram';
import { DEFAULT_COMMAND_SHORTCUTS, findShortcut, keyMatches } from './shortcuts';
import { makeSession, model, node, nodeOf, sample } from './session-testing';

const key = (k: string, extra: Record<string, boolean> = {}) => ({ key: k, ...extra });

describe('state', () => {
    it('describes a built-in command with its shortcut', () => {
        const { session } = makeSession();

        session.select(['a']);

        expect(session.commands.state('delete')).toMatchObject({ id: 'delete', label: 'Delete', available: true, reason: '', diagnostics: [], shortcut: { key: 'Delete' } });
        expect(session.commands.state('undo').shortcut).toEqual({ key: 'z', command: true });
        expect(session.commands.state('fit').shortcut).toBeUndefined();
    });

    it('explains why a command is unavailable', () => {
        const { session } = makeSession();

        expect(session.commands.state('delete')).toMatchObject({ available: false });
        expect(session.commands.state('delete').reason).toMatch(/Nothing|nothing/);
        expect(session.commands.state('undo').available).toBe(false);
        expect(session.commands.state('does-not-exist')).toMatchObject({ id: 'does-not-exist', available: false, reason: 'The command is not registered.' });
        expect(session.commands.availability('does-not-exist').available).toBe(false);
    });

    it('lists the requested commands or everything', () => {
        const { session } = makeSession();

        expect(session.commands.list(['undo', 'redo', 'fit']).map((s) => s.id)).toEqual(['undo', 'redo', 'fit']);
        const all = session.commands.list().map((s) => s.id);

        for (const id of [
            'undo',
            'redo',
            'copy',
            'cut',
            'paste',
            'duplicate',
            'delete',
            'select-all',
            'group',
            'ungroup',
            'bring-to-front',
            'send-to-back',
            'forward',
            'backward',
            'align-x',
            'align-y',
            'distribute-x',
            'distribute-y',
            'fit',
            'fit-selection',
            'zoom-in',
            'zoom-out',
            'tool-select',
            'tool-pan',
            'tool-connect',
            'select',
            'pan',
            'connect',
            'nudge-ArrowRight-1',
            'nudge-ArrowUp-10'
        ]) {
            expect(all, id).toContain(id);
        }
    });

    it('follows the selection and the policy', () => {
        const { session } = makeSession();

        expect(session.commands.state('align-x').available).toBe(false);
        session.select(['a', 'b']);
        expect(session.commands.state('align-x').available).toBe(true);
        expect(session.commands.state('distribute-x').available).toBe(false);
        session.select(['a', 'b', 'c']);
        expect(session.commands.state('distribute-x').available).toBe(true);

        session.configureEditing({ readOnly: true });
        expect(session.commands.state('align-x')).toMatchObject({ available: false });
        expect(session.commands.state('fit').available).toBe(true);
        expect(session.commands.state('select-all').available).toBe(true);
        expect(session.commands.state('connect').available).toBe(false);
    });

    it('exposes the context', () => {
        const { session } = makeSession();

        session.select(['a']);
        session.focus('b');

        expect(session.commands.context).toEqual({ pageId: 'page', selectedIds: ['a'], focusedId: 'b' });
    });
});

describe('execute', () => {
    it('runs history commands through the editor policy', () => {
        const { session, store } = makeSession();

        session.select(['a']);
        expect(session.commands.execute('rotate').status).toBe('committed');
        expect(nodeOf(store, 'a').rotation).toBe(15);
        expect(session.commands.execute('undo').status).toBe('committed');
        expect(nodeOf(store, 'a').rotation).toBe(0);
        expect(session.commands.execute('redo').status).toBe('committed');
        expect(session.commands.execute('redo')).toMatchObject({ status: 'rejected', commandId: 'redo' });
    });

    it('runs edits, ordering, arranging and deleting', () => {
        const { session, store } = makeSession(model([node('a', 0, 0), node('b', 200, 40), node('c', 400, 90)]));

        session.select(['a', 'b', 'c']);
        expect(session.commands.execute('align-y').status).toBe('committed');
        // The three centers (25, 65, 115) meet at the center of the 0..140 union.
        expect(['a', 'b', 'c'].map((id) => nodeOf(store, id).bounds.y)).toEqual([45, 45, 45]);

        session.select(['a']);
        expect(session.commands.execute('front').status).toBe('committed');
        expect(store.getOrder('nodes')).toEqual(['b', 'c', 'a']);
        expect(session.commands.execute('bring-to-front').status).toBe('noop');
        expect(session.commands.execute('send-to-back').status).toBe('committed');

        expect(session.commands.execute('duplicate').status).toBe('committed');
        expect(store.getSnapshot().nodes).toHaveLength(4);
        expect(session.commands.execute('delete').status).toBe('committed');
        expect(store.getSnapshot().nodes).toHaveLength(3);
    });

    it('groups and ungroups the selection', () => {
        const { session, store } = makeSession();

        session.select(['a', 'b']);
        const grouped = session.commands.execute('group');

        expect(grouped.status).toBe('committed');
        expect(grouped.createdIds).toHaveLength(1);
        expect(nodeOf(store, 'a').parentId).toBe(grouped.createdIds![0]);

        session.select([grouped.createdIds![0]]);
        expect(session.commands.execute('ungroup').status).toBe('committed');
        expect(nodeOf(store, 'a').parentId).toBeUndefined();
        expect(session.commands.state('ungroup').available).toBe(false);
    });

    it('nudges by one or ten world units', () => {
        const { session, store } = makeSession();

        session.select(['a']);
        session.commands.execute('nudge-ArrowRight-1');
        session.commands.execute('nudge-ArrowDown-10');
        session.commands.execute('nudge-ArrowLeft-10');
        session.commands.execute('nudge-ArrowUp-1');

        expect(nodeOf(store, 'a').bounds).toMatchObject({ x: -9, y: 9 });
    });

    it('changes the view without a model transaction and reports noop', () => {
        const { session, store } = makeSession();

        expect(session.commands.execute('fit').status).toBe('noop');
        expect(session.commands.execute('zoom-in').status).toBe('noop');
        expect(session.getSnapshot().viewport.zoom).toBeGreaterThan(0);
        const zoomed = session.getSnapshot().viewport.zoom;

        session.commands.execute('zoom-out');
        expect(session.getSnapshot().viewport.zoom).toBeCloseTo(zoomed / 1.2, 9);

        session.select(['c']);
        session.commands.execute('fit-selection');
        expect(session.worldToScreen({ x: 450, y: 25 })).toMatchObject({ x: 400, y: 300 });

        session.commands.execute('tool-pan');
        expect(session.getSnapshot().activeTool).toBe('pan');
        session.commands.execute('connect');
        expect(session.getSnapshot().activeTool).toBe('connect');
        session.commands.execute('tool-select');
        expect(session.getSnapshot().activeTool).toBe('select');

        session.select([]);
        session.commands.execute('select-all');
        expect(session.getSnapshot().selectedIds).toHaveLength(4);
        expect(store.revision).toBe(0);
        expect(session.commands.execute('fit-selection').status).toBe('noop');
        session.select([]);
        expect(session.commands.state('fit-selection').available).toBe(false);
    });

    it('never bypasses availability: a rejected command leaves the model alone', () => {
        const { session, store } = makeSession(sample(), { editingOptions: { constraints: new Map([['a', { delete: false }]]) } });

        session.select(['a']);

        expect(session.commands.execute('delete')).toMatchObject({ status: 'rejected', commandId: 'delete' });
        expect(session.commands.execute('nope').status).toBe('rejected');
        expect(store.revision).toBe(0);
    });

    it('executes a raw authoring action and rechecks it', () => {
        const { session, store } = makeSession();

        expect(session.commands.executeAction({ editor: 'node', command: { kind: 'move', delta: { x: 10, y: 0 } }, ids: ['a'] }).status).toBe('committed');
        expect(session.commands.executeAction({ editor: 'structure', command: { kind: 'page-update', id: 'page', name: 'N' } }).status).toBe('committed');
        expect(session.commands.executeAction({ editor: 'content', command: { kind: 'data', ownerId: 'a', changes: { z: 1 } } }).status).toBe('committed');
        expect(session.commands.executeAction({ editor: 'connection', command: { kind: 'path', id: 'ab', waypoints: [{ x: 1, y: 1 }], type: 'polyline' } }).status).toBe('committed');
        expect(session.commands.executeAction({ editor: 'connection', command: { kind: 'path', id: 'ghost', waypoints: [] } }).status).toBe('rejected');
        expect(session.commands.executeAction({ editor: 'history', direction: 'undo' }).status).toBe('committed');
        expect(session.commands.executeAction({ editor: 'bogus' } as never).status).toBe('rejected');
        expect(store.historySize).toBeGreaterThan(0);
    });
});

describe('registering definitions', () => {
    const move: DiagramCommandDefinition = {
        id: 'move-selected',
        label: 'Move selected',
        description: 'Move right by 7.',
        shortcut: { key: 'm', alt: true },
        resolve: (ctx) => {
            const ids = ctx.selectedIds.filter((id) => id !== 'ab');

            return ids.length ? { editor: 'node', command: { kind: 'move', delta: { x: 7, y: 0 } }, ids } : null;
        }
    };

    it('registers an application command that resolves against the selection', () => {
        const { session, store } = makeSession();

        session.commands.register(move);

        expect(session.commands.state('move-selected')).toMatchObject({ label: 'Move selected', description: 'Move right by 7.', available: false });
        session.select(['a']);
        expect(session.commands.state('move-selected').available).toBe(true);
        expect(session.commands.execute('move-selected').status).toBe('committed');
        expect(nodeOf(store, 'a').bounds.x).toBe(7);
        expect(session.runShortcut({ key: 'm', alt: true })).toBe(true);
        expect(nodeOf(store, 'a').bounds.x).toBe(14);
    });

    it('rejects a duplicate ID unless asked to replace, and releases with the disposer', () => {
        const { session } = makeSession();

        const off = session.commands.register(move);

        expect(() => session.commands.register(move)).toThrow(/already registered/);
        expect(() => session.commands.register({ ...move, id: '' })).toThrow();
        expect(() => session.commands.register({ id: 'x', label: 'x' } as never)).toThrow();

        off();
        expect(session.commands.state('move-selected').reason).toBe('The command is not registered.');
        off();
    });

    it('stacks replacements: the latest wins and removing it restores the one below, in any order', () => {
        const { session } = makeSession();
        const named = (label: string): DiagramCommandDefinition => ({ ...move, id: 'cmd', label, shortcut: undefined });
        const first = session.commands.register(named('first'));
        const second = session.commands.register(named('second'), true);
        const third = session.commands.register(named('third'), true);

        expect(session.commands.state('cmd').label).toBe('third');
        second();
        expect(session.commands.state('cmd').label).toBe('third');
        third();
        expect(session.commands.state('cmd').label).toBe('first');
        first();
        expect(session.commands.state('cmd').available).toBe(false);
    });

    it('can replace a built-in definition, and its shortcut follows', () => {
        const { session, store } = makeSession();

        session.select(['a']);
        const off = session.commands.register({ id: 'delete', label: 'Archive', resolve: () => ({ editor: 'node', command: { kind: 'rotate', degrees: 1 } }) }, true);

        expect(session.commands.state('delete').label).toBe('Archive');
        session.runShortcut({ key: 'Delete' });
        expect(nodeOf(store, 'a').rotation).toBe(1);
        expect(store.getRecord('nodes', 'a')).toBeDefined();
        off();
        expect(session.commands.state('delete').label).toBe('Delete');
    });

    it('lets a definition narrow availability but never grant what the editor refuses', () => {
        const { session } = makeSession(sample(), { editingOptions: { constraints: new Map([['a', { move: false }]]) } });
        const grant: DiagramCommandDefinition = { ...move, id: 'grant', availability: () => ({ available: true, diagnostics: [] }) };
        const narrow: DiagramCommandDefinition = { ...move, id: 'narrow', availability: () => ({ available: false, diagnostics: [{ code: 'invalid-command', path: '', message: 'Host rule.' }] }) };

        session.commands.register(grant);
        session.commands.register(narrow);

        session.select(['a']);
        expect(session.commands.state('grant').available).toBe(false);
        session.select(['b']);
        expect(session.commands.state('grant').available).toBe(true);
        expect(session.commands.state('narrow')).toMatchObject({ available: false, reason: 'Host rule.' });
        expect(session.commands.execute('narrow').status).toBe('rejected');
    });

    it('survives a definition that throws', () => {
        const { session } = makeSession();

        session.commands.register({
            id: 'boom',
            label: 'Boom',
            resolve: () => {
                throw new Error('x');
            }
        });
        session.commands.register({
            id: 'boom2',
            label: 'Boom2',
            resolve: () => ({ editor: 'node', command: { kind: 'delete' } }),
            availability: () => {
                throw new Error('y');
            }
        });
        session.select(['a']);

        expect(session.commands.state('boom').available).toBe(false);
        expect(session.commands.state('boom2').available).toBe(false);
    });

    it('registers the definitions passed in the options, replacing matching IDs', () => {
        const { session } = makeSession(sample(), { commands: [{ id: 'delete', label: 'Remove', resolve: () => null }, move] });

        expect(session.commands.state('delete').label).toBe('Remove');
        expect(session.commands.state('move-selected').label).toBe('Move selected');
    });

    it('is released on disposal', () => {
        const { session } = makeSession();

        session.commands.register(move);
        session.dispose();

        expect(session.commands.state('undo').available).toBe(false);
        expect(session.commands.runShortcut({ key: 'z', command: true })).toBe(false);
        expect(session.commands.register(move)()).toBeUndefined();
    });
});

describe('keyboard shortcuts', () => {
    it('matches flags exactly and ignores case', () => {
        expect(keyMatches({ key: 'z', command: true }, key('Z', { command: true }))).toBe(true);
        expect(keyMatches({ key: 'z', command: true }, key('z', { command: true, shift: true }))).toBe(false);
        expect(keyMatches({ key: 'z', command: true }, key('z'))).toBe(false);
        expect(keyMatches({ key: 'Delete' }, key('delete'))).toBe(true);
        expect(keyMatches({ key: ']', command: true, shift: true }, key('}', { command: true, shift: true }))).toBe(true);
        expect(keyMatches({ key: 'a' }, { key: undefined } as never)).toBe(false);
        expect(findShortcut(DEFAULT_COMMAND_SHORTCUTS, key('y', { command: true }))!.id).toBe('redo');
    });

    it('runs undo, redo, duplicate and delete', () => {
        const { session, store } = makeSession();

        session.select(['a']);
        session.edit({ kind: 'move', delta: { x: 10, y: 0 } });
        expect(session.runShortcut(key('z', { command: true }))).toBe(true);
        expect(nodeOf(store, 'a').bounds.x).toBe(0);
        expect(session.runShortcut(key('z', { command: true, shift: true }))).toBe(true);
        expect(nodeOf(store, 'a').bounds.x).toBe(10);
        session.runShortcut(key('z', { command: true }));
        expect(session.runShortcut(key('y', { command: true }))).toBe(true);
        expect(nodeOf(store, 'a').bounds.x).toBe(10);

        expect(session.runShortcut(key('d', { command: true }))).toBe(true);
        expect(store.getSnapshot().nodes).toHaveLength(4);
        expect(session.runShortcut(key('Delete'))).toBe(true);
        expect(store.getSnapshot().nodes).toHaveLength(3);
        session.select(['b']);
        expect(session.runShortcut(key('Backspace'))).toBe(true);
    });

    it('orders with the bracket keys', () => {
        const { session, store } = makeSession();

        session.select(['a']);
        session.runShortcut(key(']', { command: true, shift: true }));
        expect(store.getOrder('nodes')).toEqual(['b', 'c', 'a']);
        session.runShortcut(key('[', { command: true }));
        expect(store.getOrder('nodes')).toEqual(['b', 'a', 'c']);
        session.runShortcut(key('[', { command: true, shift: true }));
        expect(store.getOrder('nodes')).toEqual(['a', 'b', 'c']);
        session.runShortcut(key(']', { command: true }));
        expect(store.getOrder('nodes')).toEqual(['b', 'a', 'c']);
    });

    it('rotates with Alt+R and nudges with Alt+Arrow by one and with Shift by ten', () => {
        const { session, store } = makeSession();

        session.select(['a']);
        session.runShortcut(key('r', { alt: true }));
        expect(nodeOf(store, 'a').rotation).toBe(15);
        session.runShortcut(key('ArrowRight', { alt: true }));
        session.runShortcut(key('ArrowDown', { alt: true, shift: true }));

        expect(nodeOf(store, 'a').bounds).toMatchObject({ x: 1, y: 10 });
        // A plain arrow navigates focus instead of nudging.
        session.runShortcut(key('ArrowRight'));
        expect(nodeOf(store, 'a').bounds.x).toBe(1);
    });

    it('is policy gated: an unavailable command does not consume the key', () => {
        const { session, store } = makeSession(sample(), { editingOptions: { readOnly: true } });

        session.select(['a']);

        expect(session.runShortcut(key('Delete'))).toBe(false);
        expect(session.runShortcut(key('ArrowRight', { alt: true }))).toBe(false);
        expect(store.revision).toBe(0);
        // With nothing selected Delete is not ours either.
        expect(makeSession().session.runShortcut(key('Delete'))).toBe(false);
    });

    it('gives a definition shortcut precedence over the built-in mapping', () => {
        const { session, store } = makeSession();

        session.commands.register({ id: 'mine', label: 'Mine', shortcut: { key: 'Delete' }, resolve: () => ({ editor: 'node', command: { kind: 'rotate', degrees: 2 } }) });
        session.select(['a']);
        session.runShortcut(key('Delete'));

        expect(nodeOf(store, 'a').rotation).toBe(2);
        expect(store.getRecord('nodes', 'a')).toBeDefined();
    });

    it('replaces the whole mapping with commandShortcuts, disabling definition shortcuts and nudges', () => {
        const { session, store } = makeSession(sample(), { commandShortcuts: [{ id: 'rotate', key: 'q' }], commands: [{ id: 'mine', label: 'Mine', shortcut: { key: 'w' }, resolve: () => ({ editor: 'node', command: { kind: 'delete' } }) }] });

        session.select(['a']);

        expect(session.commands.hasCustomShortcuts).toBe(true);
        expect(session.commands.state('rotate').shortcut).toEqual({ key: 'q' });
        expect(session.commands.state('delete').shortcut).toBeUndefined();
        expect(session.runShortcut(key('q'))).toBe(true);
        expect(nodeOf(store, 'a').rotation).toBe(15);
        expect(session.runShortcut(key('Delete'))).toBe(false);
        expect(session.runShortcut(key('w'))).toBe(false);
        expect(session.runShortcut(key('ArrowRight', { alt: true }))).toBe(false);

        session.commands.configureShortcuts([]);
        expect(session.runShortcut(key('q'))).toBe(false);
        expect(session.commands.hasCustomShortcuts).toBe(true);

        session.commands.configureShortcuts(undefined);
        expect(session.commands.hasCustomShortcuts).toBe(false);
        expect(session.runShortcut(key('Delete'))).toBe(true);
    });

    it('lets explicit editing shortcuts win until the registry mapping is replaced', () => {
        const { session, store } = makeSession(sample(), {
            editingOptions: {
                shortcuts: [
                    { key: 'x', action: { kind: 'rotate', degrees: 90 } },
                    { key: 'u', action: { kind: 'undo' } }
                ]
            }
        });

        session.select(['a']);

        expect(session.runShortcut(key('Delete'))).toBe(false);
        expect(session.runShortcut(key('x'))).toBe(true);
        expect(nodeOf(store, 'a').rotation).toBe(90);
        expect(session.runShortcut(key('u'))).toBe(true);
        expect(nodeOf(store, 'a').rotation).toBe(0);

        session.commands.configureShortcuts([{ id: 'delete', key: 'Delete' }]);
        expect(session.runShortcut(key('Delete'))).toBe(true);

        session.configureEditing({ shortcuts: [] });
        session.commands.configureShortcuts(undefined);
        expect(session.runShortcut(key('Delete'))).toBe(false);
    });

    it('does nothing for malformed input', () => {
        const { session } = makeSession();

        expect(session.commands.runShortcut(undefined as never)).toBe(false);
        expect(session.commands.runShortcut({ key: 5 } as never)).toBe(false);
    });
});

describe('clipboard through the session', () => {
    const memory = () => {
        let text = '';
        const transport: DiagramClipboardTransport = {
            write: vi.fn(async (t: string) => {
                text = t;
            }),
            read: vi.fn(async () => text)
        };

        return {
            transport,
            get text() {
                return text;
            },
            set text(v: string) {
                text = v;
            }
        };
    };

    it('copies, then pastes the roots of the copied graph and selects them', async () => {
        const mem = memory();
        const { session, store } = makeSession(sample(), { clipboardTransport: mem.transport });

        session.select(['a', 'b', 'ab']);
        expect((await session.clipboard.run('copy')).status).toBe('copied');
        expect(mem.text).toContain('primeui.diagram.fragment');
        expect(store.getSnapshot().nodes).toHaveLength(3);

        expect((await session.clipboard.run('paste')).status).toBe('committed');
        expect(store.getSnapshot().nodes).toHaveLength(5);
        expect(store.getSnapshot().connectors).toHaveLength(2);
        expect(session.getSnapshot().selectedIds).toHaveLength(3);
        expect(store.historySize).toBe(1);

        session.undo();
        expect(store.getSnapshot().nodes).toHaveLength(3);
    });

    it('cuts after the write and the command registry drives the same path', async () => {
        const mem = memory();
        const { session, store } = makeSession(sample(), { clipboardTransport: mem.transport });

        session.select(['c']);
        expect(session.commands.state('cut').available).toBe(true);
        expect(session.commands.execute('cut').status).toBe('pending');
        await vi.waitFor(() => expect(store.getRecord('nodes', 'c')).toBeUndefined());
        expect(mem.text).toContain('"c"');

        session.commands.execute('paste');
        await vi.waitFor(() => expect(store.getSnapshot().nodes).toHaveLength(3));
    });

    it('keeps cut, paste and duplicate behind the editor policy but lets copy through', async () => {
        const mem = memory();
        const { session, store } = makeSession(sample(), { clipboardTransport: mem.transport, editingOptions: { readOnly: true } });

        session.select(['a']);
        expect((await session.clipboard.run('copy')).status).toBe('copied');
        expect(session.clipboard.availability('copy').available).toBe(true);
        expect(session.clipboard.availability('cut').available).toBe(false);
        expect(session.clipboard.availability('paste').available).toBe(false);
        expect(session.clipboard.availability('duplicate').available).toBe(false);
        expect(session.commands.state('copy').available).toBe(true);
        expect(session.commands.state('cut').available).toBe(false);

        await session.clipboard.run('cut');
        await session.clipboard.run('paste');
        expect(session.clipboard.pasteText(mem.text).status).toBe('rejected');
        expect(session.clipboard.duplicate().status).toBe('rejected');
        expect(store.getSnapshot().nodes).toHaveLength(3);
        expect(mem.transport.read).not.toHaveBeenCalled();
    });

    it('duplicates the selection with an offset and selects the copies', () => {
        const { session, store } = makeSession();

        session.select(['a']);
        const result = session.clipboard.duplicate(undefined, { x: 50, y: 0 });

        expect(result.status).toBe('committed');
        expect(store.getRecord('nodes', result.createdIds![0])!.bounds.x).toBe(50);
        expect(session.getSnapshot().selectedIds).toEqual(result.createdIds);
    });

    it('reports a missing transport instead of pretending', async () => {
        const { session } = makeSession();

        session.select(['a']);

        expect((await session.clipboard.run('copy')).status).toBe('rejected');
        expect(session.clipboard.availability('copy').available).toBe(false);
        session.clipboard.configure({ write: async () => undefined, read: async () => '' });
        expect(session.clipboard.availability('copy').available).toBe(true);
    });

    it('pastes text onto the session page and rejects garbage', () => {
        const { session, store } = makeSession();

        session.select(['a']);
        const text = session.clipboard.capture();

        expect(text.ok).toBe(true);
        expect(session.clipboard.pasteText((text as { text: string }).text).status).toBe('committed');
        expect(store.getSnapshot().nodes).toHaveLength(4);
        expect(session.clipboard.pasteText('not json').status).toBe('rejected');
        expect(session.clipboard.getSnapshot().status).toBe('rejected');
    });

    it('forwards clipboard state to subscribers and stops after the session is disposed', () => {
        const { session } = makeSession();
        const seen: string[] = [];
        const off = session.clipboard.subscribe((s) => seen.push(s.status));

        session.select(['a']);
        session.clipboard.duplicate();
        expect(seen).toContain('committed');
        expect(off()).toBe(true);
        session.dispose();
        expect(session.clipboard.getSnapshot().status).toBe('disposed');
    });

    it('rebuilds on a page change and pastes onto the new page', () => {
        const input = model([node('a'), node('o', 0, 0, { pageId: 'second', layerId: 'layer2' })], [], {
            pages: [
                { id: 'page', name: 'One' },
                { id: 'second', name: 'Two' }
            ],
            layers: [
                { id: 'layer', pageId: 'page', name: 'L1' },
                { id: 'layer2', pageId: 'second', name: 'L2' }
            ]
        });
        const { session, store } = makeSession(input);

        session.select(['a']);
        const text = (session.clipboard.capture() as { text: string }).text;

        session.setPage('second');
        expect(session.clipboard.pasteText(text).status).toBe('committed');
        expect(store.getSnapshot().nodes.filter((n) => n.pageId === 'second')).toHaveLength(2);
    });

    it('does not paste into a locked layer', () => {
        const input = model([node('a')], [], {
            layers: [
                { id: 'layer', pageId: 'page', name: 'L' },
                { id: 'free', pageId: 'page', name: 'F' }
            ]
        });
        const { session } = makeSession(input);

        session.select(['a']);
        const text = (session.clipboard.capture() as { text: string }).text;

        session.structure.execute({ kind: 'layer-update', id: 'layer', changes: { locked: true } });
        // The first unlocked layer receives it instead; locking everything leaves no target.
        expect(session.clipboard.pasteText(text).status).toBe('committed');
        session.structure.execute({ kind: 'layer-update', id: 'free', changes: { locked: true } });
        expect(session.clipboard.pasteText(text).status).toBe('rejected');
        expect(session.clipboard.pasteText(text, { pageId: 'page', layerId: 'layer' }).status).toBe('rejected');
    });
});
