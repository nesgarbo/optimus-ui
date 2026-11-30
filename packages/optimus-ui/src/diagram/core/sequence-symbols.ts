/**
 * The artwork of the Sequence profile: frames with a tab, participant headers, lifelines, occurrence marks, destruction crosses and executions.
 * The artwork follows the theme through the `nodeFill` and `currentColor` tokens.
 *
 * @module diagram/core/sequence-symbols
 */
import type { DiagramSymbolDefinition, DiagramSymbolGraphic } from '@openng/optimus-ui/types/diagram';

const LINE = { fill: 'none', stroke: 'currentColor', strokeWidth: 1 } as const;
const BODY = { fill: 'nodeFill', stroke: 'currentColor', strokeWidth: 1 } as const;

const path = (key: string, d: string, paint: Partial<DiagramSymbolGraphic> = LINE): DiagramSymbolGraphic => ({ kind: 'path', key, d, ...paint }) as DiagramSymbolGraphic;
const rect = (key: string, x: number, y: number, width: number, height: number, paint: Partial<DiagramSymbolGraphic> = LINE): DiagramSymbolGraphic => ({ kind: 'rect', key, x, y, width, height, ...paint }) as DiagramSymbolGraphic;
const ellipse = (key: string, cx: number, cy: number, rx: number, ry: number, paint: Partial<DiagramSymbolGraphic>): DiagramSymbolGraphic => ({ kind: 'ellipse', key, cx, cy, rx, ry, ...paint }) as DiagramSymbolGraphic;

const symbol = (kind: string, name: string, description: string, width: number, height: number, graphics: DiagramSymbolGraphic[]): DiagramSymbolDefinition => ({
    id: `sequence.${kind}`,
    name,
    description,
    category: 'Sequence',
    width,
    height,
    boundary: 'rectangle',
    graphics,
    ports: []
});

/** The ten symbols the Sequence nodes reference: `interaction`, `object`, `actor`, `lifeline`, `occurrence`, `destruction`, `execution`, `atomic`, `fragment` and `operand`. */
export function createDiagramSequenceSymbols(): DiagramSymbolDefinition[] {
    return [
        symbol('interaction', 'Interaction frame', 'The sd frame that owns an interaction.', 720, 650, [rect('frame', 0, 0, 720, 650), path('tab', 'M 0 0 L 100 0 L 100 14 L 88 26 L 0 26 Z', BODY)]),
        symbol('object', 'Object participant', 'A participant drawn as a box.', 140, 56, [rect('box', 0, 0, 140, 56, BODY)]),
        symbol('actor', 'Actor participant', 'A participant drawn as a stick figure.', 140, 66, [ellipse('head', 70, 10, 8, 8, BODY), path('body', 'M 70 18 L 70 38 M 56 26 L 84 26 M 70 38 L 58 52 M 70 38 L 82 52', { ...LINE, strokeWidth: 1.5 })]),
        symbol('lifeline', 'Lifeline', 'The dashed line of a participant.', 12, 500, [path('line', 'M 6 0 L 6 500', { ...LINE, strokeDash: [9, 7] })]),
        symbol('occurrence', 'Message occurrence', 'The end of a message on a lifeline.', 8, 8, [ellipse('dot', 4, 4, 2.5, 2.5, { fill: 'currentColor', stroke: 'none', opacity: 0.35 })]),
        symbol('destruction', 'Destruction', 'The cross that ends a lifeline.', 24, 24, [path('cross', 'M 3 3 L 21 21 M 21 3 L 3 21', { ...LINE, strokeWidth: 2 })]),
        symbol('execution', 'Execution', 'The activation bar of a lifeline.', 12, 100, [rect('bar', 0, 0, 12, 100, BODY)]),
        symbol('atomic', 'Execution boundary', 'A boundary of an execution on a lifeline.', 8, 8, [path('tick', 'M 0 4 L 8 4', { ...LINE, opacity: 0.35 })]),
        symbol('fragment', 'Combined fragment', 'A frame with an operator tab.', 520, 240, [rect('frame', 0, 0, 520, 240), path('tab', 'M 0 0 L 52 0 L 52 14 L 42 26 L 0 26 Z', BODY)]),
        symbol('operand', 'Interaction operand', 'The dashed top line that separates operands.', 520, 180, [path('separator', 'M 0 0 L 520 0', { ...LINE, strokeDash: [6, 4] })])
    ];
}
