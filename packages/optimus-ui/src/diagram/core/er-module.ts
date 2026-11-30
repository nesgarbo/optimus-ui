/**
 * The ER notation module: semantic validation and the remapping of entity identities when records are pasted.
 *
 * @module diagram/core/er-module
 */
import type { DiagramNotationEnvelope, DiagramNotationModule, DiagramNotationRemapContext, DiagramReadonly } from '@openng/optimus-ui/types/diagram';
import { ER_MODULE_ID, ER_VERSION } from './er-model';
import { validateDiagramEr } from './er-validate';
import { cloneNotationData, isRecordObject } from './notation-support';

function remap(envelope: DiagramReadonly<DiagramNotationEnvelope>, context: DiagramNotationRemapContext): DiagramNotationEnvelope {
    if (envelope.version !== ER_VERSION || !isRecordObject(envelope.data) || envelope.data['kind'] === 'relationship') return envelope as DiagramNotationEnvelope;

    const data = cloneNotationData(envelope.data) as Record<string, unknown>;
    const map = (id: unknown): string => (typeof id === 'string' ? (context.ids.get(id) ?? id) : (id as string));

    data['headerId'] = map(data['headerId']);
    data['fieldsId'] = map(data['fieldsId']);

    for (const field of data['fields'] as Record<string, unknown>[]) for (const key of ['id', 'leftPortId', 'rightPortId']) field[key] = map(field[key]);

    return { ...(envelope as DiagramNotationEnvelope), data: data as unknown as DiagramNotationEnvelope['data'] };
}

/** The ER module. Install it with `createDiagramStore(model, { notationModules: [createDiagramErModule()] })`. */
export function createDiagramErModule(): DiagramNotationModule {
    return { id: ER_MODULE_ID, validate: validateDiagramEr, remap };
}
