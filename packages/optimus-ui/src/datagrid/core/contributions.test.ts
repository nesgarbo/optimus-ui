import { describe, expect, it, vi } from 'vitest';
import { contributions, contributionsVersion, onContributionsChange, resolveContributions } from './contributions';
import { DataGridEngine } from './engine';
import { liveDataPlugin } from './live';

// What this protects: the items a plugin adds to a point of the interface, their order, their text (the application's text, the plugin's text by
// locale, English, then the key), the `when` / `enabled` / `pressed` state with a faulty function counted as hidden, disabled and not pressed, and
// the Pause updates item that `liveDataPlugin({ pauseButton: true })` adds to the toolbar.

const host = (locale = 'en', text: Record<string, unknown> = {}) => ({ getLocale: () => locale, localeText: () => text });

describe('plugin contributions', () => {
    it('sorts the items of a point by order, then by the order they were added in', () => {
        const grid = host();
        const tools = contributions(grid, 'csvTools');
        tools.add('toolbar', { command: 'a', id: 'a', labelKey: 'csvTools.a', order: 2 });
        tools.add('toolbar', { command: 'b', id: 'b', labelKey: 'csvTools.b' });
        tools.add('toolbar', { command: 'c', id: 'c', labelKey: 'csvTools.c' });
        tools.add('columnMenu', { command: 'd', id: 'd', labelKey: 'csvTools.d' });
        expect(resolveContributions(grid, 'toolbar').map((item) => item.id)).toEqual(['b', 'c', 'a']);
        expect(resolveContributions(grid, 'columnMenu').map((item) => item.id)).toEqual(['d']);
        expect(resolveContributions(grid, 'contextMenu')).toEqual([]);
    });

    it('takes an item back with the function add returns and tells the listeners', () => {
        const grid = host();
        const listener = vi.fn();
        const stop = onContributionsChange(grid, listener);
        const take = contributions(grid, 'p').add('toolbar', { command: 'x', id: 'x', labelKey: 'p.x' });
        expect(listener).toHaveBeenCalledTimes(1);
        const version = contributionsVersion(grid);
        take();
        expect(contributionsVersion(grid)).toBe(version + 1);
        expect(resolveContributions(grid, 'toolbar')).toEqual([]);
        stop();
    });

    it('looks the label up in the application text, then the plugin texts for the locale, then English, then the key', () => {
        const tools = (grid: object) => {
            const t = contributions(grid, 'csvTools');
            t.locale({ en: { copy: 'Copy as CSV', only: 'Only English' }, de: { copy: 'Als CSV kopieren' } });
            for (const key of ['copy', 'only', 'none']) t.add('toolbar', { command: key, id: key, labelKey: `csvTools.${key}` });
        };
        const german = host('de-AT');
        tools(german);
        expect(resolveContributions(german, 'toolbar').map((item) => item.label)).toEqual(['Als CSV kopieren', 'Only English', 'csvTools.none']);
        const own = host('en', { 'csvTools.copy': 'Mine' });
        tools(own);
        expect(resolveContributions(own, 'toolbar')[0]?.label).toBe('Mine');
    });

    it('hides, disables and unpresses an item whose function throws, and reports it once', () => {
        const grid = host();
        const report = vi.fn();
        vi.stubGlobal('reportError', report);
        const tools = contributions(grid, 'p');
        tools.add('toolbar', {
            command: 'a',
            id: 'a',
            labelKey: 'p.a',
            when: () => {
                throw new Error('when');
            }
        });
        tools.add('toolbar', {
            command: 'b',
            id: 'b',
            labelKey: 'p.b',
            enabled: () => {
                throw new Error('enabled');
            },
            pressed: () => {
                throw new Error('pressed');
            }
        });
        tools.add('toolbar', { command: 'c', id: 'c', labelKey: 'p.c', enabled: (target) => target === 1, when: (target) => target !== 0 });
        const first = resolveContributions(grid, 'toolbar', 1);
        expect(first.map((item) => [item.id, item.disabled, item.pressed])).toEqual([
            ['b', true, false],
            ['c', false, undefined]
        ]);
        resolveContributions(grid, 'toolbar', 1);
        expect(report).toHaveBeenCalledTimes(2);
        expect(resolveContributions(grid, 'toolbar', 2).find((item) => item.id === 'c')?.disabled).toBe(true);
        expect(resolveContributions(grid, 'toolbar', 0).find((item) => item.id === 'c')).toBeUndefined();
        vi.unstubAllGlobals();
    });

    it('adds the Pause updates toggle of liveDataPlugin({ pauseButton: true }) and keeps it in step with the feed', () => {
        const engine = new DataGridEngine({ data: [{ id: 1 }], dataKey: 'id', plugins: [liveDataPlugin({ pauseButton: true })] } as never);
        const items = () => resolveContributions(engine as never, 'toolbar');
        expect(items().map((item) => [item.id, item.label, item.command, item.pressed])).toEqual([['live-pause', 'Pause updates', 'live.togglePause', false]]);
        const changes = vi.fn();
        onContributionsChange(engine as never, changes);
        engine.executeCommand('live.togglePause');
        expect(items()[0]?.pressed).toBe(true);
        expect(changes).toHaveBeenCalled();
        engine.executeCommand('live.togglePause');
        expect(items()[0]?.pressed).toBe(false);
    });

    it('adds nothing without the pauseButton option', () => {
        const engine = new DataGridEngine({ data: [{ id: 1 }], dataKey: 'id', plugins: [liveDataPlugin()] } as never);
        expect(resolveContributions(engine as never, 'toolbar')).toEqual([]);
    });
});
