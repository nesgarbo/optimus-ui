import { readDiagramSequence } from '@openng/optimus-ui/diagram';
import type { DiagramModel, DiagramReadonly } from '@openng/optimus-ui/types/diagram';

const GROUPS: Record<string, string> = {
    interaction: 'Interactions',
    participant: 'Participants',
    lifeline: 'Lifelines',
    message: 'Messages',
    occurrence: 'Message occurrences',
    execution: 'Executions',
    executionOccurrence: 'Execution boundaries',
    fragment: 'Fragments',
    operand: 'Operands'
};

/** Every Sequence record of a model, grouped by kind and named for a select. */
export function sequenceEntityGroups(doc: DiagramReadonly<DiagramModel>): { label: string; items: { label: string; id: string }[] }[] {
    const groups = new Map<string, { label: string; id: string }[]>();

    const nameFor = (id: string) => {
        const data = readDiagramSequence(doc.nodes.find((n) => n.id === id));

        return data && 'name' in data && data.name ? data.name : id;
    };

    const participantFor = (id: string) => {
        const data = readDiagramSequence(doc.nodes.find((n) => n.id === id));

        return data?.kind === 'lifeline' ? nameFor(data.participantId) : id;
    };

    for (const record of [...doc.nodes, ...doc.connectors]) {
        const data = readDiagramSequence(record);

        if (!data || data.kind === 'page') continue;

        let label = 'name' in data && data.name ? data.name : (GROUPS[data.kind] ?? data.kind);

        if (data.kind === 'lifeline') label = nameFor(data.participantId) + ' · lifeline';

        if (data.kind === 'occurrence') {
            const message = readDiagramSequence(doc.connectors.find((e) => e.id === data.messageId));

            label = participantFor(data.lifelineId) + ' · ' + (data.role === 'send' ? 'send ' : 'receive ') + (message?.kind === 'message' ? message.name : data.messageId) + ' @ ' + data.position;
        }

        if (data.kind === 'executionOccurrence') {
            const execution = readDiagramSequence(doc.nodes.find((n) => n.id === data.executionId));
            const boundary = execution?.kind === 'execution' ? (execution.startId === record.id && execution.finishId === record.id ? 'start/finish' : execution.startId === record.id ? 'start' : 'finish') : 'boundary';

            label = participantFor(data.lifelineId) + ' · ' + nameFor(data.executionId) + ' ' + boundary + ' @ ' + data.position;
        }

        if (data.kind === 'execution') label = participantFor(data.lifelineId) + ' · ' + (data.name || 'Execution');

        if (data.kind === 'operand') label = nameFor(data.fragmentId) + ' · [' + (data.guard || 'unguarded') + ']';

        if (data.kind === 'fragment') label = (data.name || 'Fragment') + ' · ' + data.operator;

        if (data.kind === 'message') label = (data.name || 'Message') + ' · ' + data.sort;

        const group = GROUPS[data.kind] ?? data.kind;
        const items = groups.get(group) ?? [];

        items.push({ id: record.id, label });
        groups.set(group, items);
    }

    return [...groups].map(([label, items]) => ({ label, items }));
}
