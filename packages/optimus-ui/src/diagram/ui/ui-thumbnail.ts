import { Directive, effect, ElementRef, inject, input } from '@angular/core';
import type { DiagramBounds, DiagramReadonly, DiagramScene, DiagramShape, DiagramSymbolGraphic, DiagramSymbolPlacement } from '@openng/optimus-ui/types/diagram';
import { matrixToSvg } from '../core/geometry';
import { diagramPathToSvg } from '../core/routing-path';
import { diagramShapePath } from '../core/shapes';

const SVG_NS = 'http://www.w3.org/2000/svg';

/** What a thumbnail draws: an inert scene and the symbol artwork that replaces the boundary of its symbol nodes. */
export interface DiagramThumbnailSource {
    scene: DiagramReadonly<DiagramScene>;
    placements: readonly DiagramSymbolPlacement[];
}

let counter = 0;

function element<K extends keyof SVGElementTagNameMap>(tag: K, attributes: Record<string, string | number | undefined> = {}): SVGElementTagNameMap[K] {
    const el = document.createElementNS(SVG_NS, tag);

    for (const [key, value] of Object.entries(attributes)) if (value !== undefined) el.setAttribute(key, String(value));

    return el;
}

/** The theme paints become classes the structural style colors with the tokens of the diagram; explicit hex paints stay as they are. */
function paint(el: SVGElement, graphic: DiagramReadonly<DiagramSymbolGraphic>): void {
    const classes: string[] = [];

    for (const [name, value] of [
        ['fill', graphic.fill],
        ['stroke', graphic.stroke]
    ] as const) {
        if (value === undefined || value === 'none') el.setAttribute(name, 'none');
        else if (value === 'nodeFill') classes.push(`p-diagram-${name}-node`);
        else if (value === 'currentColor') classes.push(`p-diagram-${name}-line`);
        else el.setAttribute(name, value);
    }

    if (graphic.stroke !== undefined && graphic.stroke !== 'none') {
        el.setAttribute('stroke-width', String(graphic.strokeWidth ?? 1));
        el.setAttribute('vector-effect', 'non-scaling-stroke');
    }

    if (graphic.strokeDash) el.setAttribute('stroke-dasharray', graphic.strokeDash.join(' '));

    if (graphic.opacity !== undefined) el.setAttribute('opacity', String(graphic.opacity));

    if (graphic.transform) el.setAttribute('transform', matrixToSvg(graphic.transform));

    if (classes.length) el.setAttribute('class', classes.join(' '));
}

function drawGraphic(graphic: DiagramReadonly<DiagramSymbolGraphic>): SVGElement | null {
    let el: SVGElement | null = null;

    switch (graphic.kind) {
        case 'path':
            el = element('path', { d: graphic.d });
            break;
        case 'rect':
            el = element('rect', { x: graphic.x, y: graphic.y, width: graphic.width, height: graphic.height, rx: graphic.rx });
            break;
        case 'ellipse':
            el = element('ellipse', { cx: graphic.cx, cy: graphic.cy, rx: graphic.rx, ry: graphic.ry });
            break;
        case 'text':
            el = element('text', { x: graphic.x, y: graphic.y, 'font-size': graphic.fontSize, 'text-anchor': graphic.anchor });
            el.textContent = graphic.text;
            break;
        case 'image':
            el = element('image', { x: graphic.x, y: graphic.y, width: graphic.width, height: graphic.height, href: graphic.source });
            break;
    }

    if (el) paint(el, graphic);

    return el;
}

/** Draws an inert scene into an SVG element: shapes, symbol artwork and connector paths. No application template is instantiated. */
export function renderDiagramThumbnail(svg: SVGSVGElement, source: DiagramThumbnailSource | null, padding = 4): void {
    svg.replaceChildren();

    if (!source) return;

    const { scene, placements } = source;
    const bounds: DiagramBounds = scene.worldBounds ?? { x: 0, y: 0, width: 100, height: 60 };
    const byNode = new Map(placements.map((placement) => [placement.nodeId, placement]));
    const defs = element('defs');

    svg.setAttribute('viewBox', `${bounds.x - padding} ${bounds.y - padding} ${Math.max(bounds.width, 1) + padding * 2} ${Math.max(bounds.height, 1) + padding * 2}`);
    svg.append(defs);

    for (const connector of scene.connectors) {
        if (connector.hidden) continue;

        svg.append(element('path', { d: diagramPathToSvg(connector.path), class: 'p-diagram-thumbnail-connector', fill: 'none' }));
    }

    for (const node of scene.nodes) {
        if (node.hidden) continue;

        const placement = byNode.get(node.id);

        if (placement && placement.resolution.status === 'ready') {
            const symbol = placement.resolution.symbol;
            const id = `p-diagram-thumbnail-clip-${++counter}`;
            const clip = element('clipPath', { id });
            const group = element('g', { transform: matrixToSvg(placement.matrix), 'clip-path': `url(#${id})` });

            clip.append(element('rect', { x: 0, y: 0, width: symbol.width, height: symbol.height }));
            defs.append(clip);

            for (const graphic of symbol.graphics) {
                const drawn = drawGraphic(graphic);

                if (drawn) group.append(drawn);
            }

            svg.append(group);

            continue;
        }

        svg.append(element('path', { d: diagramShapePath(node.shape as DiagramShape, node.localBounds.width, node.localBounds.height), transform: matrixToSvg(node.transform), class: 'p-diagram-thumbnail-node' }));
    }
}

/**
 * Draws a palette item or a drag preview: `<svg pDiagramThumbnail [thumbnail]="row.thumbnail">`.
 * @group Directives
 */
@Directive({
    selector: 'svg[pDiagramThumbnail]',
    standalone: true,
    host: { class: 'p-diagram-thumbnail', 'aria-hidden': 'true', focusable: 'false' }
})
export class DiagramThumbnail {
    readonly thumbnail = input<DiagramThumbnailSource | null>(null, { alias: 'pDiagramThumbnail' });

    private readonly svg = inject<ElementRef<SVGSVGElement>>(ElementRef);

    constructor() {
        effect(() => renderDiagramThumbnail(this.svg.nativeElement, this.thumbnail()));
    }
}
