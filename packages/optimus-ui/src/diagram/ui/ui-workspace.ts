import { computed, Directive, forwardRef, InjectionToken, input, output, signal, untracked } from '@angular/core';
import type { DiagramLayer, DiagramPage, DiagramReadonly, DiagramStructureCommand } from '@openng/optimus-ui/types/diagram';
import { createDiagramId } from '../core/ids';
import { DiagramContextPart } from './ui-base';
import { DiagramUIStyle } from './style/diagramuistyle';
import { fillDiagramText } from './ui-text';

type Page = DiagramReadonly<DiagramPage>;
type Layer = DiagramReadonly<DiagramLayer>;

/**
 * The pages and layers of the diagram and what edits them. The host owns navigation: the active page is the root's `pageId`, and a
 * page or insertion layer is chosen by asking the host through `pageChange` and `layerChange`. Saved edits (add, rename, order, hide, lock,
 * remove) go through the structure editor, so policy and history apply.
 */
@Directive({ standalone: true })
export abstract class DiagramWorkspaceModel extends DiagramContextPart {
    /**
     * The layer new content is inserted into. The host owns it: bind it to the actual insertion operation.
     * @group Props
     */
    readonly activeLayerId = input<string>('');
    /**
     * Emits the page the user asks for. The host updates the root's `pageId`.
     * @group Emits
     */
    readonly pageChange = output<string>();
    /**
     * Emits the insertion layer the user asks for.
     * @group Emits
     */
    readonly layerChange = output<string>();

    /** The outcome of the last edit that was refused. */
    readonly feedback = signal('');
    /** Unsubmitted names, by key (`page:<id>`, `layer:<id>`, `new-page`, `new-layer`). They stay while the same record is current. */
    readonly drafts = signal<Readonly<Record<string, string>>>({});
    /** The page the session shows. */
    readonly pageId = computed(() => this.diagram.interaction().pageId);
    readonly model = computed(() => this.diagram.model());
    readonly pages = computed(() => this.model().pages);
    /** The layers of the current page, in paint order. */
    readonly layers = computed(() => this.model().layers.filter((layer) => layer.pageId === this.pageId()));
    readonly currentPage = computed<Page | undefined>(() => this.pages().find((page) => page.id === this.pageId()));
    readonly currentLayer = computed<Layer | undefined>(() => this.layers().find((layer) => layer.id === this.activeLayerId()));
    readonly pageOptions = computed(() => this.pages().map((page) => ({ label: page.name, value: page.id })));
    readonly layerOptions = computed(() => this.layers().map((layer) => ({ label: layer.name, value: layer.id })));
    /** Where the content of the current layer can go when it is removed: the other layers of the page. */
    readonly relocationOptions = computed(() => this.layerOptions().filter((option) => option.value !== this.activeLayerId()));
    readonly requestedRelocation = signal('');
    readonly chosenRelocation = computed(() => {
        const options = this.relocationOptions();

        return options.find((option) => option.value === this.requestedRelocation())?.value ?? options[0]?.value ?? '';
    });
    /** True while an edit waits for an approval. */
    readonly hasPending = computed(() => this.pendingModel() !== null && this.pendingModel() === this.model());
    readonly pageHasContent = computed(() => this.contentOfPage(this.pageId()) > 0);
    readonly layerHasContent = computed(() => this.contentOfLayer(this.activeLayerId()) > 0);

    private readonly pendingModel = signal<unknown>(null);

    // Drafts

    /** The unsubmitted text of a key, or the fallback while there is none. */
    draftValue(key: string, fallback = ''): string {
        return this.drafts()[key] ?? fallback;
    }

    setDraft(key: string, value: string): void {
        this.drafts.update((drafts) => ({ ...drafts, [key]: value }));
    }

    private clearDraft(key: string): void {
        this.drafts.update((drafts) => {
            const rest = { ...drafts };

            delete rest[key];

            return rest;
        });
    }

    // Availability

    /** Whether the structure command would be accepted by the editor and the panel's own policy. */
    available(command: DiagramStructureCommand): boolean {
        this.model();
        this.diagram.interaction();

        return this.diagram.session().structure.availability(command).available;
    }

    /** Why the structure command is not available; empty when it is. */
    reason(command: DiagramStructureCommand): string {
        this.model();
        this.diagram.interaction();

        return this.diagram.session().structure.availability(command).diagnostics[0]?.message ?? '';
    }

    canAddPage = (): boolean => this.available(this.addPageCommand('x'));
    canRenamePage = (id: string): boolean => !!this.pageOf(id) && this.available({ kind: 'page-update', id, name: this.pageOf(id)!.name });
    canRemovePage = (id: string): boolean => this.pages().length > 1 && this.contentOfPage(id) === 0 && this.available({ kind: 'page-remove', id, cascade: true });
    canAddLayer = (): boolean => !!this.currentPage() && this.available({ kind: 'layer-add', layer: { id: 'x', pageId: this.pageId(), name: 'x' } });
    canRenameLayer = (id: string): boolean => !!this.layerOf(id) && this.available({ kind: 'layer-update', id, changes: { name: this.layerOf(id)!.name } });
    canSetVisibility = (id: string): boolean => !!this.layerOf(id) && this.available({ kind: 'layer-update', id, changes: { visible: this.layerOf(id)!.visible === false } });
    canSetLock = (id: string): boolean => !!this.layerOf(id) && this.available({ kind: 'layer-update', id, changes: { locked: !this.layerOf(id)!.locked } });
    canMoveLayer = (id: string, delta: -1 | 1): boolean => !!this.reordered(id, delta) && this.available({ kind: 'layer-order', pageId: this.pageId(), ids: this.reordered(id, delta)! });
    canRemoveLayer = (id: string): boolean => {
        const layer = this.layerOf(id);

        if (!layer || this.layers().length < 2) return false;

        const target = this.relocationFor(id);

        return this.available({ kind: 'layer-remove', id, ...(this.contentOfLayer(id) ? { relocateTo: target } : {}) }) && (this.contentOfLayer(id) === 0 || !!target);
    };

    // Navigation (host requests)

    selectPage(id: string): boolean {
        if (!this.pageOf(id)) return false;

        this.pageChange.emit(id);

        return true;
    }

    selectLayer(id: string): boolean {
        if (!this.layerOf(id)) return false;

        this.layerChange.emit(id);

        return true;
    }

    // Saved edits

    /** Adds a page with its first layer, named by the draft when there is one, and asks the host to show it. */
    addPage(): boolean {
        const name = this.draftValue('new-page').trim() || fillDiagramText(`${this.t().newPage} {n}`, { n: this.pages().length + 1 });
        const command = this.addPageCommand(name);

        if (!this.run(command) || command.kind !== 'page-add') return false;

        this.clearDraft('new-page');
        this.pageChange.emit(command.page.id);
        this.layerChange.emit(command.layer.id);

        return true;
    }

    renamePage(id: string, name = this.draftValue(`page:${id}`, this.pageOf(id)?.name ?? '')): boolean {
        const page = this.pageOf(id);
        const next = name.trim();

        if (!page || !next) return this.refuse(this.t().pageName);

        if (next === page.name) return true;

        if (!this.run({ kind: 'page-update', id, name: next })) return false;

        this.clearDraft(`page:${id}`);

        return true;
    }

    removePage(id: string): boolean {
        if (this.pages().length < 2) return this.refuse(this.t().removePage);

        if (this.contentOfPage(id) > 0) return this.refuse(this.t().removePage);

        const survivor = this.pages().find((page) => page.id !== id);

        if (!this.run({ kind: 'page-remove', id, cascade: true })) return false;

        if (id === this.pageId() && survivor) this.pageChange.emit(survivor.id);

        return true;
    }

    addLayer(): boolean {
        const page = this.currentPage();

        if (!page) return false;

        const name = this.draftValue('new-layer').trim() || fillDiagramText(`${this.t().newLayer} {n}`, { n: this.layers().length + 1 });
        const layer: DiagramLayer = { id: createDiagramId('layer', this.usedIds()), pageId: page.id, name };

        if (!this.run({ kind: 'layer-add', layer })) return false;

        this.clearDraft('new-layer');
        this.layerChange.emit(layer.id);

        return true;
    }

    renameLayer(id: string, name = this.draftValue(`layer:${id}`, this.layerOf(id)?.name ?? '')): boolean {
        const layer = this.layerOf(id);
        const next = name.trim();

        if (!layer || !next) return this.refuse(this.t().layerName);

        if (next === layer.name) return true;

        if (!this.run({ kind: 'layer-update', id, changes: { name: next } })) return false;

        this.clearDraft(`layer:${id}`);

        return true;
    }

    setVisibility(id: string, visible: boolean): boolean {
        return !!this.layerOf(id) && this.run({ kind: 'layer-update', id, changes: { visible } });
    }

    setLock(id: string, locked: boolean): boolean {
        return !!this.layerOf(id) && this.run({ kind: 'layer-update', id, changes: { locked } });
    }

    /** Moves a layer one place toward the back (`-1`) or the front (`1`) of the paint order. */
    moveLayer(id: string, delta: -1 | 1): boolean {
        const ids = this.reordered(id, delta);

        return !!ids && this.run({ kind: 'layer-order', pageId: this.pageId(), ids });
    }

    /** Removes a layer; a layer with content needs the layer its content moves to (`chosenRelocation` by default). */
    removeLayer(id: string, relocateTo = this.relocationFor(id)): boolean {
        if (this.layers().length < 2) return this.refuse(this.t().removeLayer);

        const hasContent = this.contentOfLayer(id) > 0;

        if (hasContent && !relocateTo) return this.refuse(this.t().relocateTo);

        const survivor = this.layers().find((layer) => layer.id !== id);

        if (!this.run({ kind: 'layer-remove', id, ...(hasContent ? { relocateTo } : {}) })) return false;

        if (id === this.activeLayerId() && survivor) this.layerChange.emit((hasContent && relocateTo) || survivor.id);

        return true;
    }

    /** Nodes and connectors that live on a layer. */
    contentOfLayer(id: string): number {
        const model = this.model();

        return model.nodes.filter((node) => node.layerId === id).length + model.connectors.filter((connector) => connector.layerId === id).length;
    }

    contentOfPage(id: string): number {
        const model = this.model();

        return model.nodes.filter((node) => node.pageId === id).length + model.connectors.filter((connector) => connector.pageId === id).length;
    }

    /** The layer the content of `id` would move to. */
    relocationFor(id: string): string {
        const requested = untracked(this.requestedRelocation);
        const others = this.layers().filter((layer) => layer.id !== id);

        return others.find((layer) => layer.id === requested)?.id ?? others[0]?.id ?? '';
    }

    pageOf(id: string): Page | undefined {
        return this.pages().find((page) => page.id === id);
    }

    layerOf(id: string): Layer | undefined {
        return this.layers().find((layer) => layer.id === id);
    }

    private addPageCommand(name: string): DiagramStructureCommand {
        const used = this.usedIds();
        const pageId = createDiagramId('page', used);

        used.add(pageId);

        return { kind: 'page-add', page: { id: pageId, name }, layer: { id: createDiagramId('layer', used), pageId, name: this.t().newLayer } };
    }

    private usedIds(): Set<string> {
        const model = this.model();

        return new Set<string>([...model.pages.map((p) => p.id), ...model.layers.map((l) => l.id), ...model.nodes.map((n) => n.id), ...model.connectors.map((c) => c.id)]);
    }

    private reordered(id: string, delta: -1 | 1): string[] | null {
        const ids = this.layers().map((layer) => layer.id);
        const from = ids.indexOf(id);
        const to = from + delta;

        if (from < 0 || to < 0 || to >= ids.length) return null;

        [ids[from], ids[to]] = [ids[to], ids[from]];

        return ids;
    }

    private run(command: DiagramStructureCommand): boolean {
        const result = this.diagram.session().structure.execute(command);

        if (result.status === 'committed') {
            this.feedback.set('');

            return true;
        }

        if (result.status === 'pending') {
            this.pendingModel.set(this.model());
            this.feedback.set(this.t().pending);

            return false;
        }

        this.feedback.set(fillDiagramText(this.t().rejected, { reason: result.diagnostics[0]?.message ?? '' }));

        return false;
    }

    private refuse(reason: string): boolean {
        this.feedback.set(fillDiagramText(this.t().rejected, { reason }));

        return false;
    }
}

/** What Pages and Layers read: supplied by the workspace part or by `diagramWorkspace` on a root. */
export const DIAGRAM_WORKSPACE_CONTEXT = new InjectionToken<DiagramWorkspaceModel>('DIAGRAM_WORKSPACE_CONTEXT');

/**
 * Attach it to a root (or any element under one) to place Pages and Layers independently: `<p-diagram-root diagramWorkspace [activeLayerId]="layer()" (pageChange)="..." (layerChange)="...">`.
 */
@Directive({
    // eslint-disable-next-line @angular-eslint/directive-selector
    selector: '[diagramWorkspace]',
    exportAs: 'diagramWorkspace',
    standalone: true,
    providers: [DiagramUIStyle, { provide: DIAGRAM_WORKSPACE_CONTEXT, useExisting: forwardRef(() => DiagramWorkspaceHost) }]
})
export class DiagramWorkspaceHost extends DiagramWorkspaceModel {}
