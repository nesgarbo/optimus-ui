/**
 * The UML Class notation module: semantic validation and the remapping of classifier identities when records are pasted. Hooks are pure and
 * synchronous; nothing here touches a store.
 *
 * @module diagram/core/uml-module
 */
import type { DiagramNotationEnvelope, DiagramNotationModule, DiagramNotationRemapContext, DiagramReadonly } from '@openng/optimus-ui/types/diagram';
import { cloneNotationData, isRecordObject } from './notation-support';
import { UML_MODULE_ID, UML_VERSION } from './uml-model';
import { validateDiagramUml } from './uml-validate';

function remap(envelope: DiagramReadonly<DiagramNotationEnvelope>, context: DiagramNotationRemapContext): DiagramNotationEnvelope {
    if (envelope.version !== UML_VERSION || !isRecordObject(envelope.data) || envelope.data['kind'] === 'relationship') return envelope as DiagramNotationEnvelope;

    const data = cloneNotationData(envelope.data) as Record<string, unknown>;
    const map = (id: unknown): string => (typeof id === 'string' ? (context.ids.get(id) ?? id) : (id as string));

    data['headerId'] = map(data['headerId']);

    for (const compartment of data['compartments'] as Record<string, unknown>[]) {
        compartment['id'] = map(compartment['id']);

        for (const row of compartment['rows'] as Record<string, unknown>[]) for (const key of ['id', 'leftPortId', 'rightPortId']) row[key] = map(row[key]);
    }

    return { ...(envelope as DiagramNotationEnvelope), data: data as unknown as DiagramNotationEnvelope['data'] };
}

/** The UML Class module. Install it with `createDiagramStore(model, { notationModules: [createDiagramUmlModule()] })`. */
export function createDiagramUmlModule(): DiagramNotationModule {
    return { id: UML_MODULE_ID, validate: validateDiagramUml, remap };
}
