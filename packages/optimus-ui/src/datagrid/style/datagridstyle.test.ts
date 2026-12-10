import { TestBed } from '@angular/core/testing';
import { dt, Theme } from '@openng/optimus-ui-styled';
import Aura from '@openng/optimus-ui-themes/aura';
import { describe, expect, it } from 'vitest';
import { DataGridClasses, DataGridStyle, prefixDataGridClasses, prefixDataGridCss } from './datagridstyle';

TestBed.configureTestingModule({ providers: [DataGridStyle] });

const create = () => TestBed.runInInjectionContext(() => new DataGridStyle());
const style = create();
const css = style.style as unknown as string;
const classes = style.classes as Record<string, unknown>;

// The tokens of the Theming page (`--p-data-grid-*`), name for name.
const TOKENS = [
    'surface',
    'border-color',
    'input-border-color',
    'border-radius',
    'text-color',
    'muted-text-color',
    'header-background',
    'header-text-color',
    'row-background',
    'row-hover-background',
    'row-hover-strength',
    'row-striped-background',
    'gridline-color',
    'row-selected-background',
    'row-selected-hover-background',
    'row-selected-text-color',
    'group-background',
    'footer-background',
    'detail-background',
    'frozen-seam-color',
    'row-number-color',
    'tree-indent',
    'resize-indicator-width',
    'resize-indicator-color',
    'cell-padding',
    'cell-sm-padding',
    'cell-lg-padding',
    'cell-padding-block',
    'cell-padding-inline',
    'focus-ring-color',
    'focus-ring-width',
    'focus-ring-offset',
    'range-border-color',
    'sort-active-color',
    'row-selected-border-color',
    'selection-border-color',
    'selection-hover-border-color',
    'accent-color',
    'accent-contrast-color',
    'invalid-color',
    'invalid-text-color',
    'skeleton-background',
    'flash-color',
    'flash-up-color',
    'flash-down-color',
    'flash-edge',
    'modified-color',
    'modified-size',
    'flash-duration',
    'search-background',
    'search-current-background',
    'overlay-z-index',
    'overlay-shadow',
    'drag-shadow',
    'floating-shadow',
    'reveal-shadow',
    'context-menu-border-radius',
    'error-retry-border-radius',
    'motion-duration',
    'motion-fade-duration'
];

// The attributes of the Data Attributes page, plus the ones the page calls internal (data-placed, data-skip...) and the ones the stylesheet and the grid
// read that the page leaves out of its table (read from the DOM of the original).
const ATTRIBUTES = new Set([
    'data-scope',
    'data-part',
    'data-density',
    'data-selection-mode',
    'data-striped-rows',
    'data-show-gridlines',
    'data-row-hover',
    'data-column-hover',
    'data-highlight-on-select',
    'data-resizable-columns',
    'data-loading',
    'data-computing',
    'data-tool-panel',
    'data-row-height',
    'data-header-height',
    'data-row-span',
    'data-auto-height',
    'data-scrolling',
    'data-resizing',
    'data-reordering',
    'data-filling',
    'data-row-reordering',
    'data-row-drop',
    'data-frozen-columns',
    'data-range',
    'data-index',
    'data-key',
    'data-selected',
    'data-odd',
    'data-hover',
    'data-context-menu',
    'data-pinned',
    'data-modified',
    'data-editing',
    'data-field',
    'data-frozen',
    'data-hidden',
    'data-selection-cell',
    'data-collapsible',
    'data-labelled',
    'data-align',
    'data-col-span',
    'data-sorted',
    'data-unsorted',
    'data-sort-order',
    'data-sort-index',
    'data-match',
    'data-expanded',
    'data-expandable',
    'data-indeterminate',
    'data-disabled',
    'data-page',
    'data-active',
    'data-display',
    'data-flash',
    'data-flash-again',
    'data-flash-hold',
    'data-search-match',
    'data-search-current',
    'data-drag-source',
    'data-drop-target',
    'data-drop-position',
    'data-busy',
    'data-format',
    'data-pivot-kind',
    'data-zone',
    // internal layout attributes
    'data-placed',
    'data-skip',
    'data-declared',
    'data-prepaint',
    'data-frozen-seam',
    'data-pivot-hidden',
    'data-visually-hidden',
    'data-foot',
    // read off the DOM of the original
    'data-invalid',
    'data-reorder-source',
    'data-open-start',
    'data-open-end',
    'data-end',
    'data-width',
    'data-placement',
    'data-open',
    'data-focus',
    'data-preset',
    'data-checked',
    'data-dragging',
    'data-drop',
    'data-depth',
    'data-action'
]);

// The class names are part of the public contract (`DataGridClasses`, the `p-data-grid-*` list of the data attributes page), so what this
// protects is that the enum, the map the parts read and the stylesheet agree on them.
describe('DataGridStyle', () => {
    it('is named dataGrid, so the theme kebab-cases it to --p-data-grid-*', () => {
        expect(style.name).toBe('dataGrid');
    });

    it('gives every part of the enum an entry in the class map, with the same class', () => {
        for (const [part, className] of Object.entries(DataGridClasses)) {
            const entry = classes[part];

            expect(entry, part).toBeDefined();
            expect(String(entry), part).toBe(className);
        }
    });

    it('has a class map with no part that the enum lacks', () => {
        expect(Object.keys(classes).sort()).toEqual(Object.keys(DataGridClasses).sort());
    });

    it('prefixes every class with p-data-grid and gives the root that class alone', () => {
        expect(DataGridClasses.root).toBe('p-data-grid');
        expect(classes['root']).toBe('p-data-grid');

        for (const className of Object.values(DataGridClasses)) expect(className.startsWith('p-data-grid')).toBe(true);
    });

    it('turns the camel case part names into dashes', () => {
        expect(DataGridClasses.theadCell).toBe('p-data-grid-thead-cell');
        expect(DataGridClasses.columnReorderIndicatorDown).toBe('p-data-grid-column-reorder-indicator-down');
        expect(DataGridClasses.stickyScrollbarTrack).toBe('p-data-grid-sticky-scrollbar-track');
    });

    it('keeps the part whose class differs from its data-part', () => {
        expect(DataGridClasses.rowReorderGhost).toBe('p-data-grid-row-reorder-ghost');
        expect(DataGridClasses.rowReorderIndicator).toBe('p-data-grid-row-reorder-indicator');
    });
});

describe('class prefix', () => {
    it('renames the classes and leaves tokens, animations and highlight names alone', () => {
        const out = prefixDataGridCss(css, 'acme');

        expect(out).toContain('.acme-data-grid-row');
        expect(out).toContain('.acme-data-grid {');
        expect(out).not.toMatch(/\.p-data-grid/);
        expect(out).toContain("dt('dataGrid.surface')");
        expect(out).toContain('@keyframes p-data-grid-flash');
        expect(out).toContain('::highlight(p-data-grid-search)');
        expect(out).toContain('animation-name: p-data-grid-flash-again');
        expect(out).toContain('.p-component');
        expect(out).toContain('[data-scope="datagrid"][data-part="row"]');
    });

    it('is the identity for the default prefix', () => {
        expect(prefixDataGridCss(css, 'p')).toBe(css);
        expect(prefixDataGridClasses(DataGridClasses as unknown as Record<string, string>, 'p')).toBe(DataGridClasses);
    });

    it('rejects a prefix that is not a class name start', () => {
        expect(() => prefixDataGridCss(css, 'a b')).toThrow(TypeError);
        expect(() => prefixDataGridCss(css, '1x')).toThrow(TypeError);
    });

    it('moves the class map and the stylesheet of a style together, and names the sheet by prefix', () => {
        const prefixed = create();

        expect(prefixed.styleName).toBe('dataGrid');

        prefixed.setClassPrefix('acme');

        expect(prefixed.classPrefix).toBe('acme');
        expect(prefixed.classes['root']).toBe('acme-data-grid');
        expect(prefixed.classes['theadCell']).toBe('acme-data-grid-thead-cell');
        expect(prefixed.classes['rowReorderGhost']).toBe('acme-data-grid-row-reorder-ghost');
        expect(String(prefixed.style)).toContain('.acme-data-grid-cell');
        expect(prefixed.styleName).toBe('dataGrid-acme');

        prefixed.setClassPrefix(undefined);

        expect(prefixed.classes['root']).toBe('p-data-grid');
        expect(String(prefixed.style)).toContain('.p-data-grid-cell');
    });

    it('does not touch the default style of another instance', () => {
        expect(classes['root']).toBe('p-data-grid');
        expect(css).toContain('.p-data-grid-cell');
    });
});

describe('datagrid stylesheet', () => {
    it('is a string with rules for the root, the rows and the cells', () => {
        expect(typeof css).toBe('string');
        expect(css).toContain('.p-data-grid {');
        expect(css).toContain('.p-data-grid-row');
        expect(css).toContain('.p-data-grid-cell');
    });

    it('holds the structure in the original layer, selected by data-part with no specificity', () => {
        expect(css).toContain('@layer components.datagrid-structure {');
        expect(css).toContain(':where([data-scope="datagrid"][data-part="row"])');
        expect(css).toContain(':where([data-scope="datagrid"][data-part="cell"][data-row-span]) > *');
    });

    it('reads only tokens of the Theming page, under the original names', () => {
        const used = new Set<string>();

        for (const m of css.matchAll(/dt\('dataGrid\.([\w.]+)'/g)) used.add(m[1].replace(/\./g, '-'));
        for (const m of css.matchAll(/--p-data-grid-([\w-]+)/g)) used.add(m[1]);

        expect(used.size).toBeGreaterThan(40);

        for (const name of used) {
            if (name === 'density-rest-color') continue; // written and read by the density part itself

            expect(TOKENS, name).toContain(name);
        }
    });

    it('uses no token name that is not the original', () => {
        expect(css).not.toContain("dt('datagrid.");
        expect(css).not.toContain('--p-datagrid-');
        expect(css).not.toContain('--px-data-grid-level');
    });

    it('styles the states with the data attributes of the original and no other', () => {
        const used = new Set<string>();

        for (const m of css.matchAll(/\[(data-[\w-]+)/g)) used.add(m[1]);

        for (const attribute of ['data-selected', 'data-sorted', 'data-frozen', 'data-editing', 'data-striped-rows', 'data-show-gridlines', 'data-density', 'data-flash', 'data-expandable', 'data-column-hover', 'data-pivot-kind', 'data-invalid']) {
            expect(used, attribute).toContain(attribute);
        }

        for (const attribute of used) expect(ATTRIBUTES, attribute).toContain(attribute);
    });

    it('draws the hover of a row and of a column from data-hover, with column hover switched by the root', () => {
        expect(css).toContain('.p-data-grid[data-column-hover]');
        expect(css).toContain('.p-data-grid[data-row-hover] .p-data-grid-row[data-hover]');
        expect(css).not.toMatch(/data-column-hover\]\s*\{/); // never a rule on a cell attribute of that name
    });

    it('lets the grid write the row height and the padding fallbacks as the original does', () => {
        expect(css).toContain('var(--px-data-grid-row-height, 40px)');
        expect(css).toContain("--_p-data-grid-cell-inline: 0 dt('dataGrid.cell.padding.inline')");
        expect(css).toContain("padding-block: dt('dataGrid.cell.padding.block', '0')");
    });

    it('covers the media queries: reduced motion, forced colors, contrast, coarse pointer and print', () => {
        expect(css).toContain('@media (prefers-reduced-motion: reduce)');
        expect(css).toContain('@media (forced-colors: active)');
        expect(css).toContain('@media (prefers-contrast: more)');
        expect(css).toContain('@media (pointer: coarse)');
        expect(css).toContain('@media print');
    });

    it('keeps the animations of the original', () => {
        for (const name of ['computing', 'computing-rtl', 'flash', 'flash-again', 'flash-hold', 'flash-hold-again', 'new-rows-in']) expect(css).toContain(`@keyframes p-data-grid-${name}`);
    });
});

describe('design tokens', () => {
    const resolved = () => {
        Theme.setTheme({ preset: Aura, options: { darkModeSelector: '.dark' } });

        return Theme.getComponent('dataGrid', {});
    };

    it('produce --p-data-grid-* variables from the dataGrid key of the preset', () => {
        const { css: tokens } = resolved();

        expect(tokens).toContain('--p-data-grid-surface:var(--p-content-background)');
        expect(tokens).toContain('--p-data-grid-cell-padding:0 .75rem');
        expect(tokens).toContain('--p-data-grid-cell-sm-padding:0 .5rem');
        expect(tokens).toContain('--p-data-grid-cell-lg-padding:0 1rem');
        expect(tokens).toContain('--p-data-grid-row-hover-background:light-dark(var(--p-content-hover-background), color-mix(in srgb, var(--p-surface-700) 60%, var(--p-surface-800)))');
        expect(tokens).toContain('--p-data-grid-input-border-color:light-dark(var(--p-surface-500), var(--p-surface-400))');
        expect(tokens).not.toContain('--p-datagrid-');
    });

    it('resolves dt() to the same variables', () => {
        resolved();

        expect(dt('dataGrid.row.hover.background')).toBe('var(--p-data-grid-row-hover-background)');
        expect(dt('dataGrid.cell.padding.block', '0')).toBe('var(--p-data-grid-cell-padding-block, 0)');
    });

    it('sets only tokens of the Theming page, and no colorScheme section', () => {
        const { css: tokens } = resolved();
        const names = [...tokens.matchAll(/--p-data-grid-([\w-]+):/g)].map((m) => m[1]);

        expect(names.length).toBeGreaterThanOrEqual(44);

        for (const name of names) expect(TOKENS, name).toContain(name);
    });
});
