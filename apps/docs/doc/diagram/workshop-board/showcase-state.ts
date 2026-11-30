import { DestroyRef, computed, signal } from '@angular/core';
import { DiagramRoot, createDiagramStore } from '@openng/optimus-ui/diagram';
import type { DiagramCommand, DiagramData, DiagramModel, DiagramNodeRecord, DiagramReadonly } from '@openng/optimus-ui/types/diagram';
export class ShowcaseEditor {
    readonly store;
    readonly snapshot;
    readonly editingOptions;
    readonly message = signal('Sample workspace · Changes stay in this demo.');
    private sequence = 0;
    constructor(
        private readonly initial: () => DiagramModel,
        destroyRef: DestroyRef
    ) {
        const model = initial();
        const templateKey = (node: DiagramReadonly<DiagramNodeRecord>) => node.type + ':' + String(node.data?.['kind'] ?? '');
        const minimumSizes = new Map(model.nodes.map((node) => [templateKey(node), { width: node.bounds.width, height: node.bounds.height }]));
        const result = createDiagramStore(model);
        if (result.ok === false) throw new Error('Invalid overview fixture: ' + JSON.stringify(result.diagnostics));
        this.store = result.value;
        this.snapshot = signal(this.store.getSnapshot());
        this.editingOptions = computed(() => ({
            constraints: new Map(
                this.snapshot().nodes.map((node) => {
                    const minimum = minimumSizes.get(templateKey(node));
                    return [node.id, { rotate: false, resize: node.type !== 'schema-table', minWidth: minimum?.width ?? 160, minHeight: minimum?.height ?? 126 }];
                })
            )
        }));
        const unsubscribe = this.store.subscribeCommits((commit) => {
            this.snapshot.set(this.store.getSnapshot());
            if (commit.origin.kind === 'undo') this.message.set('Last change undone.');
            else if (commit.origin.kind === 'redo') this.message.set('Last change restored.');
        });
        destroyRef.onDestroy(() => {
            unsubscribe();
            this.store.dispose();
        });
    }
    edit(commands: DiagramCommand[], success: string): boolean {
        const result = this.store.transact({ id: 'showcase-' + ++this.sequence, origin: { kind: 'user' }, commands });
        const accepted = result.status === 'committed' || result.status === 'noop';
        this.message.set(accepted ? (result.status === 'noop' ? 'No changes to save.' : success) : (result.diagnostics[0]?.message ?? 'Finish the current canvas action and try again.'));
        return accepted;
    }
    update(id: string, data: DiagramData): boolean {
        const node = this.snapshot().nodes.find((n) => n.id === id);
        if (!node) return false;
        return this.edit([{ kind: 'update', collection: 'nodes', id, changes: { data: { ...(JSON.parse(JSON.stringify(node.data ?? {})) as DiagramData), ...data } } }], 'Changes saved.');
    }
    reset(root: DiagramRoot): void {
        if (this.edit([{ kind: 'replace-model', model: this.initial() }], 'Sample restored.')) {
            root.session().select([]);
            frameOverview(root, this.snapshot().nodes[0]?.id);
        }
    }
}
export function text(node: DiagramReadonly<DiagramNodeRecord>, key: string): string {
    return String(node.data?.[key] ?? '');
}
export function selectNode(root: DiagramRoot, id: string, reveal = false): void {
    root.session().select([id]);
    root.session().focus(id);
    if (reveal) root.session().reveal(id);
}
export function frameOverview(root: DiagramRoot, firstId?: string): void {
    if (root.interaction().size.width < 600 && firstId) {
        root.session().zoomAt(0.9);
        root.session().reveal(firstId);
    } else root.session().fit();
}
