import { describe, expect, it } from 'vitest';
import type { DiagramContentState } from '@openng/optimus-ui/types/diagram';
import { edge, makeSession, model, node } from './session-testing';

const input = () =>
    model([node('a', 0, 0, { labels: [{ id: 'l1', text: 'One', position: { x: 5, y: 5 } }], data: { title: 'A', keep: 1 } }), node('b', 300, 0)], [edge('e', 'a', 'b', { labels: [{ id: 'cl', text: 'link', position: { x: 0, y: 0 } }] })]);

describe('commands', () => {
    it('adds and replaces a label, on nodes and connectors', () => {
        const { session, store } = makeSession(input());

        expect(session.content.execute({ kind: 'label', ownerId: 'a', label: { id: 'l2', text: 'Two', position: { x: 1, y: 1 } } }).status).toBe('committed');
        expect(store.getRecord('nodes', 'a')!.labels.map((l) => l.text)).toEqual(['One', 'Two']);

        session.content.execute({ kind: 'label', ownerId: 'a', label: { id: 'l1', text: 'Changed', position: { x: 5, y: 5 } } });
        expect(store.getRecord('nodes', 'a')!.labels.map((l) => l.text)).toEqual(['Changed', 'Two']);

        session.content.execute({ kind: 'label', ownerId: 'e', label: { id: 'cl', text: 'edge text', position: { x: 0, y: 0 } } });
        expect(store.getRecord('connectors', 'e')!.labels[0].text).toBe('edge text');
        expect(store.historySize).toBe(3);
    });

    it('removes a label and rejects an unknown one', () => {
        const { session, store } = makeSession(input());

        expect(session.content.execute({ kind: 'remove-label', ownerId: 'a', labelId: 'l1' }).status).toBe('committed');
        expect(store.getRecord('nodes', 'a')!.labels).toEqual([]);
        expect(session.content.execute({ kind: 'remove-label', ownerId: 'a', labelId: 'l1' }).status).toBe('rejected');
    });

    it('merges data keys without touching the rest', () => {
        const { session, store } = makeSession(input());

        session.content.execute({ kind: 'data', ownerId: 'a', changes: { title: 'Renamed', extra: { n: 2 } } });

        expect(store.getRecord('nodes', 'a')!.data).toEqual({ title: 'Renamed', keep: 1, extra: { n: 2 } });
        session.content.execute({ kind: 'data', ownerId: 'b', changes: { fresh: true } });
        expect(store.getRecord('nodes', 'b')!.data).toEqual({ fresh: true });
        expect(session.content.execute({ kind: 'data', ownerId: 'a', changes: [] as never }).status).toBe('rejected');
    });

    it('rejects unknown owners, malformed labels and unknown kinds', () => {
        const { session } = makeSession(input());

        expect(session.content.execute({ kind: 'data', ownerId: 'ghost', changes: {} }).status).toBe('rejected');
        expect(session.content.execute({ kind: 'label', ownerId: 'a', label: { id: 'x' } as never }).status).toBe('rejected');
        expect(session.content.execute({ kind: 'bogus', ownerId: 'a' } as never).status).toBe('rejected');
        // The store's own dry run refuses an ID that another record uses.
        expect(session.content.execute({ kind: 'label', ownerId: 'a', label: { id: 'b', text: 'dup', position: { x: 0, y: 0 } } }).status).toBe('rejected');
    });

    it('answers availability with the policy flags and read-only state', () => {
        const constraints = new Map([
            ['a', { labels: false }],
            ['b', { content: false }]
        ]);
        const { session } = makeSession(input(), { editingOptions: { constraints } });
        const label = { kind: 'label' as const, ownerId: 'a', label: { id: 'l9', text: 'x', position: { x: 0, y: 0 } } };

        expect(session.content.availability(label).available).toBe(false);
        expect(session.content.availability({ kind: 'data', ownerId: 'a', changes: { x: 1 } }).available).toBe(true);
        expect(session.content.availability({ kind: 'data', ownerId: 'b', changes: { x: 1 } }).available).toBe(false);

        session.configureEditing({ readOnly: true });
        expect(session.content.availability({ kind: 'data', ownerId: 'a', changes: { x: 1 } }).available).toBe(false);
        expect(session.content.execute({ kind: 'data', ownerId: 'a', changes: { x: 1 } }).status).toBe('rejected');
    });
});

describe('draft lifecycle', () => {
    it('keeps updates in the draft and commits one transaction on finish', () => {
        const { session, store } = makeSession(input());
        const states: DiagramContentState['status'][] = [];

        session.content.subscribe((s) => states.push(s.status));

        expect(session.content.begin({ kind: 'data', ownerId: 'a', changes: { title: 'T' } }).status).toBe('editing');
        expect(session.content.active).toBe(true);
        expect(session.content.ownerId).toBe('a');
        expect(session.content.draftId).toBe('a:data');

        session.content.update({ kind: 'data', ownerId: 'a', changes: { title: 'Ty' } });
        session.content.update({ kind: 'data', ownerId: 'a', changes: { title: 'Typ' } });
        expect(store.revision).toBe(0);

        const done = session.content.finish();

        expect(done.status).toBe('committed');
        expect(done.result?.status).toBe('committed');
        expect(store.getRecord('nodes', 'a')!.data!['title']).toBe('Typ');
        expect(store.historySize).toBe(1);
        expect(session.content.active).toBe(false);
        expect(states).toEqual(['editing', 'editing', 'editing', 'committed']);
    });

    it('cancel discards the draft', () => {
        const { session, store } = makeSession(input());

        session.content.begin({ kind: 'data', ownerId: 'a', changes: { title: 'T' } });

        expect(session.content.cancel().status).toBe('cancelled');
        expect(session.content.active).toBe(false);
        expect(store.revision).toBe(0);
        expect(session.content.cancel().status).toBe('cancelled');
    });

    it('a new begin replaces the open draft, and a draft belongs to one owner', () => {
        const { session } = makeSession(input());

        session.content.begin({ kind: 'data', ownerId: 'a', changes: { x: 1 } });
        session.content.begin({ kind: 'data', ownerId: 'b', changes: { x: 1 } });
        expect(session.content.ownerId).toBe('b');
        expect(session.content.update({ kind: 'data', ownerId: 'a', changes: { x: 2 } }).status).toBe('rejected');
        // The refused update leaves the draft as it was, so finishing commits the last valid command.
        expect(session.content.ownerId).toBe('b');
        expect(session.content.finish().status).toBe('committed');
    });

    it('rejects update and finish without a draft and a begin the policy forbids', () => {
        const { session } = makeSession(input(), { editingOptions: { readOnly: true } });

        expect(session.content.update({ kind: 'data', ownerId: 'a', changes: {} }).status).toBe('rejected');
        expect(session.content.finish().status).toBe('rejected');
        expect(session.content.begin({ kind: 'data', ownerId: 'a', changes: { x: 1 } }).status).toBe('rejected');
        expect(session.content.active).toBe(false);
    });

    it('goes stale when the owner is removed during the draft', () => {
        const { session } = makeSession(input());

        session.content.begin({ kind: 'data', ownerId: 'b', changes: { x: 1 } });
        session.edit({ kind: 'delete' }, ['b']);

        expect(session.content.getSnapshot().status).toBe('stale');
        expect(session.content.active).toBe(false);
    });

    it('re-checks the policy on finish', () => {
        const { session, store } = makeSession(input());

        session.content.begin({ kind: 'data', ownerId: 'a', changes: { x: 1 } });
        session.configureEditing({ constraints: new Map([['a', { content: false }]]) });

        expect(session.content.finish().status).toBe('rejected');
        expect(store.revision).toBe(0);
    });

    it('checks history replay against the policy and stops after disposal', () => {
        const { session } = makeSession(input());

        session.content.execute({ kind: 'data', ownerId: 'a', changes: { x: 1 } });
        expect(session.content.historyAvailability('undo').available).toBe(true);
        session.configureEditing({ readOnly: true });
        expect(session.content.historyAvailability('undo').available).toBe(false);

        session.dispose();
        expect(session.content.availability({ kind: 'data', ownerId: 'a', changes: {} }).available).toBe(false);
    });
});
