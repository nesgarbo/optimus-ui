import { TestBed } from '@angular/core/testing';
import { dt, evaluateDtExpressions } from '@openng/optimus-ui-styled';
import Aura from '@openng/optimus-ui-themes/aura';
import { describe, expect, it } from 'vitest';
import { GanttClasses, GanttStyle, GanttUIClasses } from './ganttstyle';

TestBed.configureTestingModule({ providers: [GanttStyle] });

const style = TestBed.runInInjectionContext(() => new GanttStyle());
const css = style.style as unknown as string;
const classes = style.classes as Record<string, unknown>;

// The public tokens of the Theming page, plus the ones the original's CSS reads (`--p-gantt-*`), name for name.
const TOKENS = [
    'background',
    'color',
    'muted-color',
    'border-color',
    'border-radius',
    'header-background',
    'header-tier-height',
    'nonworking-background',
    'today-color',
    'task-background',
    'task-color',
    'task-radius',
    'summary-background',
    'milestone-background',
    'progress-background',
    'baseline-color',
    'dependency-color',
    'selected-background',
    'focus-color',
    'ghost-background',
    'ghost-border-color',
    'ghost-color',
    'taskbar-source-opacity'
];

// The workspace and the cells write these inline (`style="--p-gantt-grid-width: 240px"`), so the stylesheet reads them with a plain var().
const INLINE = ['grid-width', 'rows-height', 'indent'];

// Classes the original's DOM carries that none of its CSS rules name (found in the live DOM).
const NO_RULE = new Set(['p-gantt-default-tooltip', 'p-gantt-diagnostic-list', 'p-gantt-label-inside', 'p-gantt-label-plain', 'p-gantt-load-effort', 'p-gantt-lower-tier', 'p-gantt-segment', 'p-gantt-settled', 'p-gantt-short', 'p-gantt-split']);

const flatten = (value: unknown): string[] => (Array.isArray(value) ? value.flatMap(flatten) : value && typeof value === 'object' ? Object.entries(value).flatMap(([k, v]) => (v ? [k] : [])) : typeof value === 'string' && value ? [value] : []);

const classOf = (key: string, params: Record<string, unknown> = {}): string[] => {
    const entry = classes[key];

    return flatten(typeof entry === 'function' ? (entry as (p: Record<string, unknown>) => unknown)(params) : entry);
};

describe('GanttStyle', () => {
    it('is named gantt, so the theme writes the tokens as --p-gantt-*', () => {
        expect(style.name).toBe('gantt');
    });

    it('gives the root the class of the original, with no p-component', () => {
        expect(GanttClasses.root).toBe('p-gantt-root');
        expect(classOf('root')).toEqual(['p-gantt-root']);
    });

    it('has a class map whose every part is a class of the enum', () => {
        const enumClasses = new Set<string>(Object.values(GanttClasses));

        for (const key of Object.keys(classes)) {
            const [first, ...rest] = classOf(key, { kind: 'summary', placement: 'inside', edge: 'start', upper: true });

            expect(enumClasses.has(first), key).toBe(true);
            for (const state of rest) expect(enumClasses.has(state), `${key} ${state}`).toBe(true);
        }
    });

    it('gives each part of the enum a part in the map, or is a state class set on another part', () => {
        const mapped = new Set(Object.keys(classes).flatMap((key) => classOf(key, { kind: 'summary', placement: 'inside', edge: 'start', upper: true })));

        for (const [key, className] of Object.entries(GanttClasses)) {
            if (!mapped.has(className)) expect(classes[key], `${key} ${className}`).toBeUndefined(); // reached only as a state of another part
        }
    });

    it('prefixes every class of the runtime with p-gantt and every class of the copied widgets with gantt', () => {
        for (const className of Object.values(GanttClasses)) expect(className.startsWith('p-gantt-')).toBe(true);
        for (const className of Object.values(GanttUIClasses)) expect(className.startsWith('gantt-')).toBe(true);
    });

    it('has a rule for every class of the enum, except the ones the original styles by nothing', () => {
        for (const className of Object.values(GanttClasses)) {
            if (NO_RULE.has(className)) continue;

            expect(css, className).toContain(`.${className}`);
        }
    });

    it('names in the enum every p-gantt class its rules select', () => {
        const enumClasses = new Set<string>(Object.values(GanttClasses));

        for (const [, className] of css.matchAll(/\.(p-gantt-[\w-]+)/g)) expect(enumClasses.has(className), className).toBe(true);
    });

    it('does not name a class of the old Syncfusion style', () => {
        for (const old of ['p-gantt-scroll', 'p-gantt-head', 'p-gantt-chart', 'p-gantt-row', 'p-gantt-tier', 'p-gantt-handle', 'p-gantt-label-start', 'p-gantt-taskbar-parent']) expect(css, old).not.toMatch(new RegExp(`\\.${old}(?![\\w-])`));
    });
});

describe('class states', () => {
    it('draws a selected row in both panes with one class', () => {
        expect(classOf('gridRow', { selected: true })).toEqual(['p-gantt-grid-row', 'p-gantt-row-selected']);
        expect(classOf('timelineRow', { selected: true })).toEqual(['p-gantt-timeline-row', 'p-gantt-row-selected']);
        expect(classOf('gridRow')).toEqual(['p-gantt-grid-row']);
    });

    it('composes the classes of a task bar the way the original does', () => {
        expect(classOf('taskbar', { kind: 'task', plain: true, placement: 'inside' })).toEqual(['p-gantt-taskbar', 'p-gantt-label-plain', 'p-gantt-label-inside']);
        expect(classOf('taskbar', { kind: 'summary', plain: true, placement: 'inside' })).toEqual(['p-gantt-taskbar', 'p-gantt-summary', 'p-gantt-label-plain', 'p-gantt-label-inside']);
        expect(classOf('taskbar', { kind: 'milestone', plain: true, placement: 'outside' })).toEqual(['p-gantt-taskbar', 'p-gantt-milestone', 'p-gantt-label-plain', 'p-gantt-label-outside']);
        expect(classOf('taskbar', { split: true, short: true, plain: true, placement: 'outside', recovered: true, source: true })).toEqual([
            'p-gantt-taskbar',
            'p-gantt-split',
            'p-gantt-short',
            'p-gantt-label-plain',
            'p-gantt-label-outside',
            'p-gantt-label-recovered',
            'p-gantt-taskbar-source'
        ]);
        expect(classOf('taskbar', { shellNone: true })).toEqual(['p-gantt-taskbar', 'p-gantt-taskbar-shell-none']);
        expect(classOf('taskbar', { linkTarget: true, linkInvalidTarget: true })).toEqual(['p-gantt-taskbar', 'p-gantt-link-target', 'p-gantt-link-invalid-target']);
    });

    it('names the two tiers, the dependency handles and the previews', () => {
        expect(classOf('timeTier', { upper: true })).toEqual(['p-gantt-time-tier', 'p-gantt-upper-tier']);
        expect(classOf('timeTier')).toEqual(['p-gantt-time-tier', 'p-gantt-lower-tier']);
        expect(classOf('linkCreate', { edge: 'finish' })).toEqual(['p-gantt-link-create', 'p-gantt-link-create-finish']);
        expect(classOf('linkCreate', { edge: 'start', reverse: true })).toEqual(['p-gantt-link-create', 'p-gantt-link-create-start', 'p-gantt-link-create-reverse']);
        expect(classOf('linkPreview', { invalid: true })).toEqual(['p-gantt-link-preview', 'p-gantt-link-preview-invalid']);
        expect(classOf('dependency', { related: true })).toEqual(['p-gantt-dependency', 'p-gantt-related']);
        expect(classOf('timeline', { linking: true, linkDragging: true })).toEqual(['p-gantt-timeline', 'p-gantt-linking', 'p-gantt-link-dragging']);
    });

    it('marks the collapsed grid and splitter, the locked and last columns and the non-working cells', () => {
        expect(classOf('grid', { collapsed: true })).toEqual(['p-gantt-grid', 'p-gantt-grid-collapsed']);
        expect(classOf('splitter', { collapsed: true })).toEqual(['p-gantt-splitter', 'p-gantt-splitter-collapsed']);
        expect(classOf('gridCell', { lastColumn: true, locked: true })).toEqual(['p-gantt-grid-cell', 'p-gantt-grid-last-column', 'p-gantt-locked']);
        expect(classOf('timeCell', { nonworking: true })).toEqual(['p-gantt-time-cell', 'p-gantt-nonworking']);
        expect(classOf('cellContent', { name: true })).toEqual(['p-gantt-cell-content', 'p-gantt-name-content']);
        expect(classOf('barShape', { segment: true })).toEqual(['p-gantt-bar-shape', 'p-gantt-segment']);
        expect(classOf('announcement', { settled: true })).toEqual(['p-gantt-announcement', 'p-gantt-settled']);
        expect(classOf('tooltip', { builtin: true })).toEqual(['p-gantt-tooltip', 'p-gantt-default-tooltip']);
    });
});

describe('gantt stylesheet', () => {
    it('is a string with rules for the root, the grid, the timeline and the bars', () => {
        expect(typeof css).toBe('string');
        expect(css).toContain('.p-gantt-root {');
        expect(css).toContain('.p-gantt-grid-row');
        expect(css).toContain('.p-gantt-timeline-row');
        expect(css).toContain('.p-gantt-taskbar {');
    });

    it('never declares a --p-* custom property, only reads them (the prebuild rejects a declaration)', () => {
        expect(css).not.toMatch(/(^|[;{\s])--p-[\w-]+\s*:/);
        expect(css).toMatch(/--_p-gantt-task-background:/); // the private ones are declared
    });

    it('reads only tokens of the Theming page, under the original names', () => {
        const used = new Set<string>();

        for (const m of css.matchAll(/dt\('gantt\.([\w.]+)'/g)) used.add(m[1].replace(/\./g, '-'));
        for (const m of css.matchAll(/--p-gantt-([\w-]+)/g)) used.add(m[1]);

        expect(used.size).toBeGreaterThan(18);

        for (const name of used) expect([...TOKENS, ...INLINE], name).toContain(name);
    });

    it('reads the three inline properties with a plain var(), as the workspace and the cells write them', () => {
        expect(css).toContain('var(--p-gantt-grid-width, 360px)');
        expect(css).toContain('var(--p-gantt-rows-height, 0px)');
        expect(css).toContain('var(--p-gantt-indent, 0px)');
    });

    it('takes the header tier height from a token, 32px by default', () => {
        expect(css).toContain("calc(2 * dt('gantt.header.tier.height', '32px'))");
    });

    it('keeps the fallbacks of the original', () => {
        expect(css).toContain("dt('gantt.border.color', '#d1d5db')");
        expect(css).toContain("dt('gantt.background', '#fff')");
        expect(css).toContain("dt('gantt.milestone.background', '#7c3aed')");
        expect(css).toContain("dt('gantt.summary.background', '#475569')");
        expect(css).toContain("dt('gantt.task.radius', '4px')");
        expect(css).toContain("dt('gantt.taskbar.source.opacity', '.6')");
    });

    it('covers the at-rules of the original', () => {
        expect(css).toContain('@media (prefers-reduced-motion: reduce)');
        expect(css).toContain('@media (forced-colors: active)');
        expect(css).toContain('@media (pointer: coarse)');
        expect(css).toContain('@media (max-width: 600px)');
        expect(css).toContain('@supports (color: color-mix(in lab,red,red))');
        expect(css).toContain('@container gantt-timeline-paint (inline-size < 15rem)');
        expect(css).toContain('container: gantt-timeline-paint / inline-size');
    });

    it('draws the timeline with the layout of the original', () => {
        expect(css).toContain('grid-template-columns: var(--p-gantt-grid-width, 360px) 4px minmax(0,1fr)');
        expect(css).toContain('.p-gantt-grid-row[aria-selected=true]');
        expect(css).toContain('.p-gantt-link-create[aria-pressed=true]');
        expect(css).toContain('.p-gantt-timeline-scroll[data-task-gesture=move]');
        expect(css).toContain('.p-gantt-dependencies .p-gantt-link:focus-visible');
    });

    it('resolves every dt() and leaves a plain CSS stylesheet', () => {
        const out = evaluateDtExpressions(css, (...args: unknown[]) => dt(...(args as Parameters<typeof dt>)) as string);

        expect(out).not.toContain('dt(');
        expect(out).toContain('var(--p-gantt-border-color, #d1d5db)');
        expect(out).toContain('var(--p-gantt-header-tier-height, 32px)');
        expect(out).toContain('var(--p-primary-color, #2563eb)');
        expect(out.split('{').length).toBe(out.split('}').length);
    });
});

describe('gantt preset', () => {
    const gantt = (Aura as unknown as { components: { gantt: Record<string, Record<string, string>> } }).components.gantt;

    it('writes the PrimeOne mapping of the original for the public tokens', () => {
        expect(gantt['root']).toMatchObject({ background: '{content.background}', color: '{text.color}', mutedColor: '{text.muted.color}', borderColor: '{content.border.color}', borderRadius: '{content.border.radius}' });
        expect(gantt['header']).toMatchObject({ background: '{content.hover.background}', tierHeight: '32px' });
        expect(gantt['summary']).toMatchObject({ background: '{text.muted.color}' });
        expect(gantt['milestone']).toMatchObject({ background: '{primary.color}' });
        expect(gantt['selected']).toMatchObject({ background: '{highlight.background}' });
        expect(gantt['task']).toMatchObject({ color: '{text.color}' });
        expect(gantt['taskbar']).toMatchObject({ sourceOpacity: '.6' });
        expect(gantt['ghost']).toMatchObject({ borderColor: '{primary.color}', color: '{text.color}' });
    });

    it('leaves to the stylesheet the tokens the original leaves to a fallback', () => {
        expect(gantt['task']['background']).toBeUndefined();
        expect(gantt['progress']).toBeUndefined();
        expect(gantt['baseline']).toBeUndefined();
        expect(gantt['today']).toBeUndefined();
        expect(gantt['focus']).toBeUndefined();
        expect(gantt['dependency']).toBeUndefined();
        expect(gantt['nonworking']).toBeUndefined();
    });

    it('has no token the stylesheet does not read', () => {
        const flat = Object.entries(gantt).flatMap(([section, values]) => Object.keys(values).map((key) => (section === 'root' ? key : `${section}-${key}`).replace(/([A-Z])/g, (c) => '-' + c.toLowerCase())));

        for (const name of flat) expect(TOKENS, name).toContain(name);
    });
});
