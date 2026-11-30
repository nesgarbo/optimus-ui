import type { DiagramModel, DiagramNodeRecord, DiagramPersistenceDiagnostic, DiagramReadonly } from '@openng/optimus-ui/types/diagram';
import type { DiagramContentAvailability } from '../context';
import { diagnoseDiagramSymbol, diagramSymbolReference } from './symbols';
import { isPlainObject } from './utils';

type Diagnostic = DiagramPersistenceDiagnostic;

/** Extension keys that start with this prefix belong to the library (symbols, notations, bindings) and are never application content. */
const LIBRARY_PREFIX = 'primeui';

function applicationKeys(extensions: unknown): string[] {
    return isPlainObject(extensions) ? Object.keys(extensions).filter((key) => !key.startsWith(LIBRARY_PREFIX)) : [];
}

/** True when the node carries a valid embedded symbol definition for the referenced ID, which keeps the symbol usable without installation. */
function hasEmbeddedSymbol(node: DiagramReadonly<DiagramNodeRecord>, id: string): boolean {
    const embedded = (node.extensions as Record<string, unknown> | undefined)?.['primeuiEmbeddedSymbol'];

    if (!isPlainObject(embedded)) return false;

    const checked = diagnoseDiagramSymbol(embedded);

    return checked.ok === true && checked.value.id === id;
}

function missingSymbol(node: DiagramReadonly<DiagramNodeRecord>, availability: DiagramContentAvailability): string | null {
    if (!availability.symbols) return null;

    const reference = diagramSymbolReference(node);

    return reference && !availability.symbols.includes(reference.id) && !hasEmbeddedSymbol(node, reference.id) ? reference.id : null;
}

/**
 * What a declaration says a node cannot show: its type, its symbol or one of its application extensions. A node drawn by a symbol is judged by
 * its symbol, not by its `symbol` type. Only the categories the declaration lists are assessed.
 */
export function diagramNodeContentIssues(node: DiagramReadonly<DiagramNodeRecord>, availability: DiagramContentAvailability): { type: boolean; symbol: string | null; extensions: string[] } {
    const hasSymbol = diagramSymbolReference(node) !== null;
    const extensions = availability.extensions ? applicationKeys(node.extensions).filter((key) => !availability.extensions!.includes(key)) : [];

    return { type: !hasSymbol && !!availability.nodeTypes && !availability.nodeTypes.includes(node.type), symbol: missingSymbol(node, availability), extensions };
}

/** True when the declaration leaves this node without its content, so the renderer shows a placeholder and keeps the saved payload. */
export function isDiagramNodeContentUnavailable(node: DiagramReadonly<DiagramNodeRecord>, availability: DiagramContentAvailability): boolean {
    const issues = diagramNodeContentIssues(node, availability);

    return issues.type || issues.symbol !== null || issues.extensions.length > 0;
}

/**
 * Diagnoses which saved content the application declares unavailable. It reads only: types, data, extensions, geometry and endpoints stay as
 * saved. A category that is left out of the declaration is not assessed; an empty list declares that none is available.
 */
export function inspectDiagramRecovery(model: DiagramReadonly<DiagramModel>, availability: DiagramContentAvailability): readonly DiagramPersistenceDiagnostic[] {
    const out: Diagnostic[] = [];
    const extensions = availability.extensions;

    const checkExtensions = (owner: unknown, path: string) => {
        if (!extensions) return;

        for (const key of applicationKeys(owner)) {
            if (!extensions.includes(key)) out.push({ code: 'unavailable-extension', path: `${path}/${key}`, message: `The extension "${key}" is not available.` });
        }
    };

    checkExtensions(model.extensions, '/extensions');
    model.pages.forEach((page, i) => checkExtensions(page.extensions, `/pages/${i}/extensions`));
    model.layers.forEach((layer, i) => checkExtensions(layer.extensions, `/layers/${i}/extensions`));

    model.nodes.forEach((node, i) => {
        const base = `/nodes/${i}`;
        const issues = diagramNodeContentIssues(node, availability);

        if (issues.type) out.push({ code: 'unavailable-node', path: `${base}/type`, message: `The node type "${node.type}" is not available.` });

        if (issues.symbol !== null) out.push({ code: 'unavailable-symbol', path: `${base}/extensions/primeuiSymbol`, message: `The symbol "${issues.symbol}" is not available.` });

        for (const key of issues.extensions) out.push({ code: 'unavailable-extension', path: `${base}/extensions/${key}`, message: `The extension "${key}" is not available.` });

        node.ports.forEach((port, p) => checkExtensions(port.extensions, `${base}/ports/${p}/extensions`));
        node.labels.forEach((label, l) => checkExtensions(label.extensions, `${base}/labels/${l}/extensions`));
    });

    model.connectors.forEach((connector, i) => {
        checkExtensions(connector.extensions, `/connectors/${i}/extensions`);
        connector.labels.forEach((label, l) => checkExtensions(label.extensions, `/connectors/${i}/labels/${l}/extensions`));
    });

    return out;
}
