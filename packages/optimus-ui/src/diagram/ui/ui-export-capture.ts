/**
 * Rendered export: captures what a mounted viewport really renders. The HTML of every node template is cloned with the computed styles of each element inlined, its
 * images, CSS images and used web fonts are embedded as data, and the clones travel through the scene as `html` graphics next to the native shapes, connectors and
 * labels. The live DOM is only read; the one temporary change (the color scheme classes) is undone before the next frame.
 */
import type {
    DiagramEdgeLayer,
    DiagramExportDiagnostic,
    DiagramExportGraphic,
    DiagramExportOptions,
    DiagramExportResult,
    DiagramExportScene,
    DiagramExportTheme,
    DiagramModel,
    DiagramReadonly,
    DiagramSceneNode
} from '@openng/optimus-ui/types/diagram';
import { trustDiagramRenderedAdapter } from '../core/export-source';
import { createDiagramExportScene, DEFAULT_EXPORT_LIMITS } from '../core/export-svg';
import { diagramShapePath } from '../core/shapes';

/** What the capture needs from a viewport. */
export interface DiagramRenderedHost {
    readonly element: HTMLElement;
    readonly alive: () => boolean;
    readonly model: () => DiagramReadonly<DiagramModel>;
    readonly geometry: (nodeId: string) => DiagramReadonly<DiagramSceneNode> | undefined;
    readonly edgeLayer: () => DiagramEdgeLayer;
}

const XHTML = 'http://www.w3.org/1999/xhtml';
const err = (code: string, message: string, extra: Partial<DiagramExportDiagnostic> = {}): DiagramExportDiagnostic => ({ severity: 'error', code, message, ...extra });
const warn = (code: string, message: string, extra: Partial<DiagramExportDiagnostic> = {}): DiagramExportDiagnostic => ({ severity: 'warning', code, message, ...extra });
const failed = (diagnostics: DiagramExportDiagnostic[]): { ok: false; diagnostics: DiagramExportDiagnostic[] } => ({ ok: false, diagnostics });

const STYLE_PROPERTIES = [
    'display',
    'position',
    'top',
    'right',
    'bottom',
    'left',
    'z-index',
    'float',
    'clear',
    'box-sizing',
    'min-width',
    'min-height',
    'max-width',
    'max-height',
    'margin-top',
    'margin-right',
    'margin-bottom',
    'margin-left',
    'padding-top',
    'padding-right',
    'padding-bottom',
    'padding-left',
    'border-top-width',
    'border-right-width',
    'border-bottom-width',
    'border-left-width',
    'border-top-style',
    'border-right-style',
    'border-bottom-style',
    'border-left-style',
    'border-top-color',
    'border-right-color',
    'border-bottom-color',
    'border-left-color',
    'border-top-left-radius',
    'border-top-right-radius',
    'border-bottom-right-radius',
    'border-bottom-left-radius',
    'outline-style',
    'outline-width',
    'outline-color',
    'outline-offset',
    'box-shadow',
    'opacity',
    'visibility',
    'overflow-x',
    'overflow-y',
    'clip-path',
    'transform',
    'transform-origin',
    'filter',
    'mix-blend-mode',
    'flex-direction',
    'flex-wrap',
    'flex-grow',
    'flex-shrink',
    'flex-basis',
    'align-items',
    'align-self',
    'align-content',
    'justify-content',
    'justify-items',
    'justify-self',
    'order',
    'row-gap',
    'column-gap',
    'grid-template-columns',
    'grid-template-rows',
    'grid-column-start',
    'grid-column-end',
    'grid-row-start',
    'grid-row-end',
    'grid-auto-flow',
    'place-items',
    'color',
    'font-family',
    'font-size',
    'font-weight',
    'font-style',
    'font-variant',
    'font-stretch',
    'font-feature-settings',
    'line-height',
    'letter-spacing',
    'word-spacing',
    'text-align',
    'text-indent',
    'text-transform',
    'text-decoration-line',
    'text-decoration-style',
    'text-decoration-color',
    'text-overflow',
    'text-shadow',
    'white-space',
    'word-break',
    'overflow-wrap',
    'vertical-align',
    'direction',
    'unicode-bidi',
    'writing-mode',
    'list-style-type',
    'list-style-position',
    'object-fit',
    'object-position',
    'aspect-ratio',
    'background-color',
    'background-image',
    'background-position',
    'background-size',
    'background-repeat',
    'background-clip',
    'background-origin',
    'fill',
    'fill-opacity',
    'fill-rule',
    'stroke',
    'stroke-width',
    'stroke-opacity',
    'stroke-linecap',
    'stroke-linejoin',
    'stroke-dasharray',
    'stroke-dashoffset',
    'stroke-miterlimit',
    'stop-color',
    'stop-opacity',
    'vector-effect'
];
const SKIP_VALUES = new Set(['', 'none', 'normal', 'auto', '0px', 'static', 'visible', 'start', 'stretch', 'baseline', 'row', 'nowrap', 'ltr', 'initial', 'repeat', 'scroll', 'medium', 'invert']);
const KEEP_ALWAYS = new Set(['display', 'box-sizing', 'color', 'font-family', 'font-size', 'font-weight', 'line-height', 'fill', 'stroke']);
const REPLACED = new Set(['img', 'svg', 'input', 'textarea', 'select', 'button', 'progress', 'meter']);
const SKIP_TAGS = new Set(['script', 'style', 'link', 'meta', 'template', 'noscript', 'iframe', 'object', 'embed', 'canvas', 'video', 'audio']);
const URL_PATTERN = /url\((["']?)(.*?)\1\)/g;

interface CaptureState {
    diagnostics: DiagnosticSink;
    families: Set<string>;
    urls: Map<string, { dataUrl?: string; bytes: number }>;
    ids: Map<Element, string>;
    elementId: string;
}
type DiagnosticSink = DiagnosticList;
type DiagnosticList = DiagramExportDiagnostic[];

const hex = (n: number): string =>
    Math.max(0, Math.min(255, Math.round(n)))
        .toString(16)
        .padStart(2, '0');

/** Resolves any CSS color the browser understands to `#rrggbb` or `#rrggbbaa` through a one pixel canvas. */
function colorToHex(dom: Document, value: string): string | null {
    const canvas = dom.createElement('canvas');

    canvas.width = canvas.height = 1;

    const context = canvas.getContext('2d', { willReadFrequently: true });

    if (!context) return null;

    context.clearRect(0, 0, 1, 1);
    context.fillStyle = '#000000';
    context.fillStyle = value;
    context.fillRect(0, 0, 1, 1);

    const [r, g, b, a] = context.getImageData(0, 0, 1, 1).data;

    if (a === 0) return 'transparent';

    return `#${hex(r)}${hex(g)}${hex(b)}${a < 255 ? hex(a) : ''}`;
}

function cssVarColor(dom: Document, host: HTMLElement, expression: string): string | null {
    const probe = dom.createElement('span');

    probe.style.cssText = `position:absolute;visibility:hidden;color:${expression}`;
    host.appendChild(probe);

    const value = host.ownerDocument.defaultView!.getComputedStyle(probe).color;

    probe.remove();

    return colorToHex(dom, value);
}

function canvasBackground(dom: Document, host: HTMLElement): string {
    const view = dom.defaultView!;

    for (let el: HTMLElement | null = host; el; el = el.parentElement) {
        const value = colorToHex(dom, view.getComputedStyle(el).backgroundColor);

        if (value && value !== 'transparent') return value;
    }

    return '#ffffff';
}

/** Reads the portable theme off the rendered CSS: node, connector and text colors as the viewport paints them. */
function readTheme(dom: Document, host: HTMLElement): Partial<DiagramExportTheme> {
    const view = dom.defaultView!;
    const node = host.querySelector('.p-diagram-node-shape-path:not(.p-diagram-node-hit)');
    const nodeStyle = node ? view.getComputedStyle(node) : null;
    const theme: Partial<DiagramExportTheme> = {};
    const put = <K extends keyof DiagramExportTheme>(key: K, value: string | null) => {
        if (value && value !== 'transparent') theme[key] = value as DiagramExportTheme[K];
    };

    put('nodeFill', (nodeStyle && colorToHex(dom, nodeStyle.fill)) || cssVarColor(dom, host, 'var(--p-diagram-node-background)'));
    put('nodeStroke', (nodeStyle && colorToHex(dom, nodeStyle.stroke)) || cssVarColor(dom, host, 'var(--p-diagram-node-border-color)'));
    put('connector', cssVarColor(dom, host, 'var(--p-diagram-connector-color)'));
    put('text', cssVarColor(dom, host, 'var(--p-diagram-node-color)') || colorToHex(dom, view.getComputedStyle(host).color));
    put('surface', cssVarColor(dom, host, 'var(--p-diagram-node-background)'));
    put('muted', cssVarColor(dom, host, 'var(--p-diagram-selection-background)'));

    const family = view
        .getComputedStyle(host)
        .fontFamily.split(',')[0]
        ?.trim()
        .replace(/^["']|["']$/g, '');

    if (family) theme.fontFamily = family;

    return theme;
}

const SCHEME_CLASSES = ['app-dark', 'dark'];

/** Runs `read` under the requested scheme and restores the page before returning; style recalculation is synchronous so nothing is painted in between. */
function underScheme<T>(dom: Document, host: HTMLElement, scheme: 'light' | 'dark' | undefined, read: () => T): T {
    if (!scheme) return read();

    const root = dom.documentElement;
    const before = SCHEME_CLASSES.map((name) => root.classList.contains(name));
    const previous = host.style.colorScheme;

    try {
        host.style.colorScheme = scheme;
        SCHEME_CLASSES.forEach((name) => root.classList.toggle(name, scheme === 'dark'));

        return read();
    } finally {
        host.style.colorScheme = previous;
        SCHEME_CLASSES.forEach((name, i) => root.classList.toggle(name, before[i]));
    }
}

/** Values that every element has until a rule changes them. */
const INITIAL: Readonly<Record<string, string>> = {
    position: 'static',
    visibility: 'visible',
    'flex-direction': 'row',
    opacity: '1',
    'flex-grow': '0',
    'flex-shrink': '1',
    order: '0',
    'fill-opacity': '1',
    'stroke-opacity': '1',
    'stroke-linecap': 'butt',
    'stroke-linejoin': 'miter',
    'stroke-miterlimit': '4',
    'stop-color': 'rgb(0, 0, 0)',
    'stop-opacity': '1',
    'font-stretch': '100%',
    'text-decoration-style': 'solid',
    'text-overflow': 'clip',
    'object-position': '50% 50%',
    'background-position': '0% 0%',
    'background-clip': 'border-box',
    'background-origin': 'padding-box',
    'background-color': 'rgba(0, 0, 0, 0)',
    'writing-mode': 'horizontal-tb',
    'unicode-bidi': 'isolate',
    'list-style-position': 'outside',
    'object-fit': 'fill',
    'stroke-width': '1px',
    'fill-rule': 'nonzero'
};
const INHERITED = new Set([
    'color',
    'font-family',
    'font-size',
    'font-weight',
    'font-style',
    'font-variant',
    'font-stretch',
    'font-feature-settings',
    'line-height',
    'letter-spacing',
    'word-spacing',
    'text-align',
    'text-indent',
    'text-transform',
    'white-space',
    'word-break',
    'overflow-wrap',
    'direction',
    'visibility',
    'list-style-type',
    'list-style-position',
    'fill',
    'fill-opacity',
    'fill-rule',
    'stroke',
    'stroke-width',
    'stroke-opacity',
    'stroke-linecap',
    'stroke-linejoin',
    'stroke-dasharray',
    'stroke-dashoffset',
    'stroke-miterlimit',
    'text-shadow'
]);

function inlineStyle(cs: CSSStyleDeclaration, state: CaptureState, extra = '', parent?: CSSStyleDeclaration, sized: 'box' | 'floor' | false = false): string {
    const parts: string[] = [];

    if (sized === 'box') parts.push(`width:${cs.getPropertyValue('width')}`, `height:${cs.getPropertyValue('height')}`);
    else if (sized === 'floor') parts.push(`min-width:${cs.getPropertyValue('width')}`, `min-height:${cs.getPropertyValue('height')}`);
    const noOutline = cs.getPropertyValue('outline-style') === 'none';

    for (const property of STYLE_PROPERTIES) {
        const value = cs.getPropertyValue(property);

        if (!KEEP_ALWAYS.has(property) && SKIP_VALUES.has(value) && !(value === '0px' && /^border-.*-width$/.test(property))) continue;

        if (INITIAL[property] === value || (parent && INHERITED.has(property) && parent.getPropertyValue(property) === value && property !== 'font-family')) continue;

        if ((noOutline && property.startsWith('outline-')) || (property === 'transform-origin' && cs.getPropertyValue('transform') === 'none')) continue;

        const widthEdge = /^border-(top|right|bottom|left)-width$/.exec(property);

        if (widthEdge && cs.getPropertyValue(`border-${widthEdge[1]}-style`) === 'none') continue;

        const edge = /^border-(top|right|bottom|left)-color$/.exec(property);

        if (edge && cs.getPropertyValue(`border-${edge[1]}-width`) === '0px') continue;

        if (property === 'font-family') {
            const first = value
                .split(',')[0]
                ?.trim()
                .replace(/^["']|["']$/g, '');

            if (first) state.families.add(first);
        }

        if ((property === 'background-image' || property === 'clip-path') && value.includes('url(')) {
            for (const match of value.matchAll(URL_PATTERN)) if (!match[2].startsWith('data:') && !match[2].startsWith('#')) state.urls.set(new URL(match[2], location.href).href, { bytes: 0 });
        }

        parts.push(`${property}:${value}`);
    }

    return parts.join(';') + extra;
}

function generated(dom: Document, source: Element, pseudo: '::before' | '::after', state: CaptureState): Element | null {
    const cs = dom.defaultView!.getComputedStyle(source, pseudo);
    const content = cs.getPropertyValue('content');

    if (!content || content === 'none' || content === 'normal') return null;

    const span = dom.createElement('span');
    const text = /^(["'])([\s\S]*)\1$/.test(content) ? content.slice(1, -1).replace(/\\([0-9a-f]{1,6})\s?/gi, (_m, code: string) => String.fromCodePoint(parseInt(code, 16))) : '';
    const display = cs.getPropertyValue('display');

    span.setAttribute('style', inlineStyle(cs, state, display === 'inline' ? ';display:inline-block' : '', dom.defaultView!.getComputedStyle(source)));
    span.textContent = text;

    return span;
}

/** How an element keeps its measured size: a fixed box for containers, replaced content and the root, a floor for text leaves so a different font cannot wrap them. */
function boxMode(source: Element, tag: string, cs: CSSStyleDeclaration, root: boolean): 'box' | 'floor' | false {
    if (cs.display === 'inline' || cs.display === 'contents') return false;

    if (root || REPLACED.has(tag) || cs.position === 'absolute' || cs.position === 'fixed' || source.children.length) return 'box';

    return 'floor';
}

function cloneStyled(source: Element, dom: Document, state: CaptureState, depth = 0, parent?: CSSStyleDeclaration): Element | null {
    const tag = source.localName.toLowerCase();

    if (SKIP_TAGS.has(tag) || depth > 64) return null;

    const view = dom.defaultView!;
    const cs = view.getComputedStyle(source);

    if (cs.display === 'none') return null;

    const clone = source.cloneNode(false) as Element;

    for (const attribute of Array.from(clone.attributes)) {
        if (attribute.name.startsWith('on') || attribute.name === 'class' || attribute.name.startsWith('_ng') || attribute.name.startsWith('ng-') || attribute.name === 'style') clone.removeAttribute(attribute.name);
    }

    clone.setAttribute('style', inlineStyle(cs, state, '', parent, boxMode(source, tag, cs, !parent)));

    if (tag === 'img') {
        const img = source as HTMLImageElement;
        const url = img.currentSrc || img.src;

        if (url && !url.startsWith('data:')) state.urls.set(new URL(url, location.href).href, { bytes: 0 });

        clone.setAttribute('src', url ? new URL(url, location.href).href : '');
        clone.removeAttribute('srcset');
        clone.removeAttribute('loading');
    }

    if (tag === 'input' || tag === 'textarea') {
        const field = source as HTMLInputElement;

        if (tag === 'textarea') clone.textContent = field.value;
        else clone.setAttribute('value', field.value);

        if (field.checked) clone.setAttribute('checked', 'checked');
    }

    const before = generated(dom, source, '::before', state);

    if (before) clone.appendChild(before);

    for (const child of Array.from(source.childNodes)) {
        if (child.nodeType === Node.TEXT_NODE) clone.appendChild(dom.createTextNode(child.textContent ?? ''));
        else if (child.nodeType === Node.ELEMENT_NODE) {
            const copy = cloneStyled(child as Element, dom, state, depth + 1, cs);

            if (copy) clone.appendChild(copy);
        }
    }

    const after = generated(dom, source, '::after', state);

    if (after) clone.appendChild(after);

    return clone;
}

function readAsDataUrl(blob: Blob): Promise<string> {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();

        reader.onload = () => resolve(String(reader.result));
        reader.onerror = () => reject(new Error('The resource could not be read.'));
        reader.readAsDataURL(blob);
    });
}

/** Fetches every collected URL once and returns the data URLs; a failing resource fails the capture. */
async function embedUrls(state: CaptureState, budget: { bytes: number; count: number; maxBytes: number; maxCount: number }, diagnostics: DiagnosticList): Promise<void> {
    for (const [url, entry] of state.urls) {
        if (entry.dataUrl) continue;

        if (budget.count + 1 > budget.maxCount) {
            diagnostics.push(err('render-resource-limit', 'The captured content uses more resources than the limit allows.'));

            return;
        }

        try {
            const response = await fetch(url);

            if (!response.ok) throw new Error(`HTTP ${response.status}`);

            const blob = await response.blob();

            budget.bytes += blob.size;
            budget.count++;

            if (budget.bytes > budget.maxBytes) {
                diagnostics.push(err('render-resource-limit', 'The captured resources are larger than the byte limit.'));

                return;
            }

            entry.dataUrl = await readAsDataUrl(blob);
            entry.bytes = blob.size;
        } catch (error) {
            diagnostics.push(err('render-resource-unavailable', `The resource ${url} could not be embedded: ${error instanceof Error ? error.message : String(error)}.`));
        }
    }
}

function substituteUrls(root: Element, state: CaptureState): void {
    const replace = (value: string): string =>
        value.replace(URL_PATTERN, (all, quote: string, url: string) => {
            const absolute = url.startsWith('data:') || url.startsWith('#') ? url : new URL(url, location.href).href;
            const data = state.urls.get(absolute)?.dataUrl;

            return data ? `url(${quote}${data}${quote})` : all;
        });

    for (const el of [root, ...Array.from(root.querySelectorAll('*'))]) {
        const style = el.getAttribute('style');

        if (style?.includes('url(')) el.setAttribute('style', replace(style));

        if (el.localName === 'img') {
            const data = state.urls.get(el.getAttribute('src') ?? '')?.dataUrl;

            if (data) el.setAttribute('src', data);
        }
    }
}

const unquote = (value: string): string => value.trim().replace(/^["']|["']$/g, '');

/** The `@font-face` rules of the page for the families the capture used, with their files embedded. Families without a rule are system fonts. */
async function collectFonts(dom: Document, families: ReadonlySet<string>, budget: { bytes: number; count: number; maxBytes: number; maxCount: number }, diagnostics: DiagnosticList): Promise<string> {
    const wanted = new Set([...families].map((family) => family.toLowerCase()));
    const rules: { family: string; text: string; urls: string[] }[] = [];
    const visit = (list: CSSRuleList, base: string) => {
        for (const rule of Array.from(list)) {
            if (rule instanceof CSSFontFaceRule) {
                const family = unquote(rule.style.getPropertyValue('font-family'));

                if (!wanted.has(family.toLowerCase())) continue;

                const src = rule.style.getPropertyValue('src');
                const choices = [...src.matchAll(/url\((["']?)(.*?)\1\)\s*(?:format\((["']?)(.*?)\3\))?/g)];
                const pick = choices.find((m) => m[4] === 'woff2') ?? choices[0];

                if (!pick) continue;

                const url = pick[2].startsWith('data:') ? pick[2] : new URL(pick[2], base).href;

                rules.push({
                    family,
                    urls: [url],
                    text: `@font-face{font-family:'${family.replace(/'/g, '')}';src:url(%URL%) format('${pick[4] || 'woff2'}');font-weight:${rule.style.getPropertyValue('font-weight') || '400'};font-style:${rule.style.getPropertyValue('font-style') || 'normal'};${rule.style.getPropertyValue('unicode-range') ? `unicode-range:${rule.style.getPropertyValue('unicode-range')};` : ''}}`
                });
            } else if ('cssRules' in rule && (rule as CSSGroupingRule).cssRules) visit((rule as CSSGroupingRule).cssRules, base);
        }
    };

    for (const sheet of Array.from(dom.styleSheets)) {
        try {
            visit(sheet.cssRules, sheet.href ?? location.href);
        } catch {
            // A cross-origin sheet is unreadable through the CSSOM; read its text when the server allows it.
            try {
                const text = await (await fetch(sheet.href ?? '')).text();
                const copy = new CSSStyleSheet();

                await copy.replace(text);
                visit(copy.cssRules, sheet.href ?? location.href);
            } catch {
                diagnostics.push(warn('render-font-unreadable', 'A cross-origin stylesheet could not be read, so its fonts are not embedded.'));
            }
        }
    }

    const state: CaptureState = { diagnostics, families: new Set(), urls: new Map(), ids: new Map(), elementId: '' };

    for (const rule of rules) if (!rule.urls[0].startsWith('data:')) state.urls.set(rule.urls[0], { bytes: 0 });

    await embedUrls(state, budget, diagnostics);

    return rules
        .map((rule) => {
            const data = rule.urls[0].startsWith('data:') ? rule.urls[0] : state.urls.get(rule.urls[0])?.dataUrl;

            return data ? rule.text.replace('%URL%', data) : '';
        })
        .join('');
}

function shapePaint(dom: Document, node: Element | null): Record<string, unknown> {
    if (!node) return {};

    const cs = dom.defaultView!.getComputedStyle(node);
    const fill = colorToHex(dom, cs.fill);
    const stroke = colorToHex(dom, cs.stroke);
    const dash =
        cs.strokeDasharray && cs.strokeDasharray !== 'none'
            ? cs.strokeDasharray
                  .split(/[ ,]+/)
                  .map((v) => parseFloat(v))
                  .filter((v) => Number.isFinite(v))
            : undefined;

    return { fill: fill ?? 'none', stroke: stroke ?? 'none', strokeWidth: parseFloat(cs.strokeWidth) || 1, strokeScaling: 'world', ...(dash?.length ? { strokeDash: dash } : {}) };
}

/**
 * Captures a rendered viewport into an export scene. Validation, theme and templates are read from the rendered source in one synchronous pass; only the
 * resources are awaited, and a change of the model during that wait fails the job.
 */
export async function captureRenderedExportScene(host: DiagramRenderedHost, value: unknown, options: DiagramExportOptions): Promise<DiagramExportResult<DiagramExportScene>> {
    const dom = host.element.ownerDocument;
    const diagnostics: DiagnosticList = [];

    if (!host.alive() || !host.element.isConnected) return failed([err('render-source-expired', 'The rendered source is unavailable: its viewport is destroyed or not mounted.')]);

    if (options.theme !== undefined) diagnostics.push(err('render-unsupported-theme', 'A source-backed export follows the rendered theme; a portable theme object, even an empty one, is not supported.'));

    for (const key of ['geometry', 'measureText', 'styles', 'symbols'] as const) {
        if ((options as Record<string, unknown>)[key] !== undefined) diagnostics.push(err('render-unsupported-option', `The ${key} option cannot be combined with a rendered source; the source supplies it.`));
    }

    if (options.colorScheme !== undefined && options.colorScheme !== 'light' && options.colorScheme !== 'dark') diagnostics.push(err('render-invalid-options', 'The color scheme must be light, dark or omitted.'));

    const layer = host.edgeLayer();

    if (options.edgeLayer !== undefined && options.edgeLayer !== layer) diagnostics.push(err('render-invalid-options', `The edge layer ${options.edgeLayer} conflicts with the ${layer} setting of the source viewport.`));

    const model = host.model();
    const supplied = value as { id?: unknown } | null;

    if (!supplied || typeof supplied !== 'object' || supplied.id !== model.id || (supplied !== (model as unknown) && JSON.stringify(supplied) !== JSON.stringify(model))) {
        diagnostics.push(err('render-source-mismatch', 'The model must equal the current model of the rendered source.'));
    }

    if (diagnostics.length) return failed(diagnostics);

    const pageIds = new Set(options.pageIds ?? model.pages.map((page) => page.id));
    const limits = { ...DEFAULT_EXPORT_LIMITS, ...options.limits };
    const budget = { bytes: 0, count: 0, maxBytes: limits.resourceBytes, maxCount: limits.resources };
    const state: CaptureState = { diagnostics, families: new Set(), urls: new Map(), ids: new Map(), elementId: '' };
    const captured = new Map<string, { shape: Record<string, unknown>; radius: number; content: Element; width: number; height: number }>();
    const mountedTypes = new Set<string>();
    const fitsPage = model.nodes.filter((node) => pageIds.has(node.pageId));

    const theme = underScheme(dom, host.element, options.colorScheme, () => {
        const read = readTheme(dom, host.element);

        for (const node of fitsPage) {
            const geometry = host.geometry(node.id);
            const element = host.element.querySelector(`[data-node-id="${CSS.escape(node.id)}"]`);

            if (!geometry || !element) continue;

            const content = element.querySelector(':scope > .p-diagram-node-content');

            if (!content || (!content.children.length && !content.textContent?.trim())) continue;

            state.elementId = node.id;

            const clone = cloneStyled(content, dom, state);

            if (!clone) continue;

            const shapeElement = element.querySelector('.p-diagram-node-shape-path:not(.p-diagram-node-hit)');
            const rx = shapeElement ? parseFloat(dom.defaultView!.getComputedStyle(shapeElement).getPropertyValue('rx')) || 0 : 0;

            captured.set(node.id, { shape: shapePaint(dom, shapeElement), radius: rx, content: clone, width: geometry.localBounds.width, height: geometry.localBounds.height });
            mountedTypes.add(node.type);
        }

        return { theme: read, background: canvasBackground(dom, host.element) };
    });

    // Nodes on pages the viewport does not show have no rendered template to capture.
    const unmounted = fitsPage.filter((node) => mountedTypes.has(node.type) && !captured.has(node.id) && !host.element.querySelector(`[data-node-id="${CSS.escape(node.id)}"]`));

    for (const node of unmounted.slice(0, 5)) diagnostics.push(warn('render-template-unmounted', 'The node is not mounted in the source viewport, so only its native shape and labels are exported.', { elementId: node.id, pageId: node.pageId }));

    const revision = host.model();

    await embedUrls(state, budget, diagnostics);

    const fontCss = await collectFonts(dom, state.families, budget, diagnostics);

    if (diagnostics.some((d) => d.severity === 'error')) return failed(diagnostics);

    if (!host.alive() || host.model() !== revision) return failed([err('render-source-changed', 'The rendered source changed while the export was prepared. Try again once it is stable.')]);

    const html = new Map<string, string>();
    const serializer = new XMLSerializer();

    for (const [id, entry] of captured) {
        substituteUrls(entry.content, state);

        const wrapper = dom.createElement('div');

        wrapper.setAttribute('xmlns', XHTML);
        wrapper.setAttribute('style', `position:relative;box-sizing:border-box;width:${entry.width}px;height:${entry.height}px;overflow:hidden`);

        if (fontCss && html.size === 0) {
            const style = dom.createElement('style');

            style.textContent = fontCss;
            wrapper.appendChild(style);
        }

        wrapper.appendChild(entry.content);
        html.set(id, serializer.serializeToString(wrapper));
    }

    const customTypes = [...mountedTypes];
    const adapters: Record<string, NonNullable<DiagramExportOptions['adapters']>[string]> = {};

    for (const type of customTypes) {
        adapters[type] = trustDiagramRenderedAdapter(({ node, geometry, theme: paint }) => {
            const entry = captured.get(node.id);
            const bounds = { ...geometry.localBounds };
            const markup = html.get(node.id);
            const look = entry?.shape ?? { fill: paint.nodeFill, stroke: paint.nodeStroke, strokeWidth: 1.5, strokeScaling: 'world' };
            const shape: DiagramExportGraphic =
                geometry.shape === 'rectangle'
                    ? ({ kind: 'rect', bounds, radius: entry?.radius ?? 0, ...look } as DiagramExportGraphic)
                    : ({ kind: 'path', d: diagramShapePath(geometry.shape as never, bounds.width, bounds.height), ...look } as DiagramExportGraphic);

            return markup ? [shape, { kind: 'html', bounds, html: markup } as DiagramExportGraphic] : [shape];
        });
    }

    const { colorScheme: _colorScheme, ...rest } = options;

    void _colorScheme;

    const scene = await createDiagramExportScene(value, {
        ...rest,
        edgeLayer: layer,
        theme: theme.theme,
        background: options.background ?? theme.background,
        customTypes: [...(options.customTypes ?? []), ...customTypes],
        adapters: { ...adapters, ...(options.adapters ?? {}) }
    });

    return scene.ok === false ? { ok: false, diagnostics: [...diagnostics, ...scene.diagnostics] } : ({ ok: true, value: scene.value, diagnostics: [...diagnostics, ...scene.diagnostics] } as DiagramExportResult<DiagramExportScene>);
}
