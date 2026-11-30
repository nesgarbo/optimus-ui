import { ChangeDetectionStrategy, Component, ElementRef, forwardRef, inject, signal, viewChild, ViewEncapsulation } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ButtonModule } from '@openng/optimus-ui/button';
import { Dialog } from '@openng/optimus-ui/dialog';
import { InputText } from '@openng/optimus-ui/inputtext';
import { Message } from '@openng/optimus-ui/message';
import { Select } from '@openng/optimus-ui/select';
import { Tabs, TabList, Tab } from '@openng/optimus-ui/tabs';
import { Tooltip } from '@openng/optimus-ui/tooltip';
import { DiagramUIPart } from './ui-base';
import { DiagramUIStyle } from './style/diagramuistyle';
import { DIAGRAM_WORKSPACE_CONTEXT, DiagramWorkspaceModel } from './ui-workspace';

let nextId = 0;

/**
 * Page navigation: one tab per page, and a dialog to add, rename and remove pages. Choosing a page asks the host (`pageChange`);
 * saved edits go through the workspace and are undoable.
 * @group Components
 */
@Component({
    selector: 'p-diagram-pages-ui',
    exportAs: 'pDiagramPagesUI',
    standalone: true,
    imports: [FormsModule, Tabs, TabList, Tab, ButtonModule, Dialog, InputText, Message, Tooltip],
    template: `
        <div class="p-diagram-workspace-row">
            <p-tabs class="p-diagram-pages-tabs" [scrollable]="true" [value]="workspace.pageId()" (valueChange)="workspace.selectPage($any($event))">
                <p-tablist [attr.aria-label]="t().pages">
                    @for (page of workspace.pages(); track page.id) {
                        <p-tab [value]="page.id">{{ page.name }}</p-tab>
                    }
                </p-tablist>
            </p-tabs>
            <p-button
                #manage
                icon="pi pi-cog"
                severity="secondary"
                size="small"
                [text]="true"
                [ariaLabel]="t().managePages"
                [pTooltip]="t().managePages"
                tooltipPosition="bottom"
                [attr.aria-haspopup]="'dialog'"
                [attr.aria-controls]="dialogId"
                (onClick)="manageOpen.set(true)"
            />
        </div>
        <p-dialog [(visible)]="manageOpen" [header]="t().managePages" [modal]="true" [draggable]="false" [resizable]="false" appendTo="body" [style]="{ width: '28rem', maxWidth: '95vw' }" (onHide)="restoreFocus()">
            <div class="p-diagram-manager" [id]="dialogId">
                @for (page of workspace.pages(); track page.id) {
                    <div class="p-diagram-manager-row">
                        <input
                            pInputText
                            class="p-inputtext-sm"
                            [attr.aria-label]="t().pageName + ': ' + page.name"
                            [value]="workspace.draftValue('page:' + page.id, page.name)"
                            (input)="workspace.setDraft('page:' + page.id, $any($event.target).value)"
                            (keydown.enter)="workspace.renamePage(page.id)"
                            (blur)="workspace.renamePage(page.id)"
                            [disabled]="!workspace.canRenamePage(page.id)"
                        />
                        <p-button
                            icon="pi pi-trash"
                            severity="secondary"
                            size="small"
                            [text]="true"
                            [ariaLabel]="t().removePage + ': ' + page.name"
                            [pTooltip]="t().removePage"
                            tooltipPosition="left"
                            [disabled]="!workspace.canRemovePage(page.id)"
                            (onClick)="workspace.removePage(page.id)"
                        />
                    </div>
                }
                <div class="p-diagram-manager-row">
                    <input
                        pInputText
                        class="p-inputtext-sm"
                        [attr.aria-label]="t().pageName"
                        [placeholder]="t().newPage"
                        [value]="workspace.draftValue('new-page')"
                        (input)="workspace.setDraft('new-page', $any($event.target).value)"
                        (keydown.enter)="workspace.addPage()"
                    />
                    <p-button icon="pi pi-plus" severity="secondary" size="small" [ariaLabel]="t().addPage" [pTooltip]="t().addPage" tooltipPosition="left" [disabled]="!workspace.canAddPage()" (onClick)="workspace.addPage()" />
                </div>
                <div role="status" aria-live="polite">
                    @if (workspace.feedback()) {
                        <p-message size="small" variant="simple" severity="warn" [text]="workspace.feedback()" />
                    }
                </div>
            </div>
            <ng-template #footer>
                <p-button size="small" [label]="t().done" (onClick)="manageOpen.set(false)" />
            </ng-template>
        </p-dialog>
    `,
    changeDetection: ChangeDetectionStrategy.OnPush,
    encapsulation: ViewEncapsulation.None,
    providers: [DiagramUIStyle],
    host: { class: 'p-diagram-pages-ui', 'data-scope': 'diagramui', 'data-part': 'pages' }
})
export class DiagramPagesUI extends DiagramUIPart {
    readonly workspace = inject(DIAGRAM_WORKSPACE_CONTEXT);
    readonly manageOpen = signal(false);
    readonly dialogId = `p-diagram-pages-dialog-${++nextId}`;
    private readonly manageButton = viewChild<ElementRef<HTMLElement>>('manage');

    /** Closing the manager returns the focus to the button that opened it. */
    restoreFocus(): void {
        (this.manageButton()?.nativeElement.querySelector('button') as HTMLElement | null)?.focus();
    }
}

/**
 * The insertion layer and a dialog to add, rename, order, hide, lock and remove layers of the current page.
 * @group Components
 */
@Component({
    selector: 'p-diagram-layers-ui',
    exportAs: 'pDiagramLayersUI',
    standalone: true,
    imports: [FormsModule, ButtonModule, Dialog, InputText, Message, Select, Tooltip],
    template: `
        <div class="p-diagram-workspace-row">
            <p-select size="small" appendTo="body" optionLabel="label" optionValue="value" [options]="workspace.layerOptions()" [ngModel]="workspace.activeLayerId()" [ariaLabel]="t().insertionLayer" (onChange)="workspace.selectLayer($event.value)" />
            <p-button
                #manage
                icon="pi pi-clone"
                severity="secondary"
                size="small"
                [text]="true"
                [ariaLabel]="t().manageLayers"
                [pTooltip]="t().manageLayers"
                tooltipPosition="bottom"
                [attr.aria-haspopup]="'dialog'"
                [attr.aria-controls]="dialogId"
                (onClick)="manageOpen.set(true)"
            />
        </div>
        <p-dialog [(visible)]="manageOpen" [header]="t().manageLayers" [modal]="true" [draggable]="false" [resizable]="false" appendTo="body" [style]="{ width: '30rem', maxWidth: '95vw' }" (onHide)="restoreFocus()">
            <div class="p-diagram-manager" [id]="dialogId">
                @for (layer of workspace.layers(); track layer.id; let first = $first; let last = $last) {
                    <div class="p-diagram-manager-row" [attr.data-active]="layer.id === workspace.activeLayerId() ? '' : null">
                        <input
                            pInputText
                            class="p-inputtext-sm"
                            [attr.aria-label]="t().layerName + ': ' + layer.name"
                            [value]="workspace.draftValue('layer:' + layer.id, layer.name)"
                            (input)="workspace.setDraft('layer:' + layer.id, $any($event.target).value)"
                            (keydown.enter)="workspace.renameLayer(layer.id)"
                            (blur)="workspace.renameLayer(layer.id)"
                            [disabled]="!workspace.canRenameLayer(layer.id)"
                        />
                        <p-button
                            [icon]="layer.visible === false ? 'pi pi-eye-slash' : 'pi pi-eye'"
                            severity="secondary"
                            size="small"
                            [text]="true"
                            [ariaLabel]="(layer.visible === false ? t().showLayer : t().hideLayer) + ': ' + layer.name"
                            [attr.aria-pressed]="layer.visible !== false"
                            [disabled]="!workspace.canSetVisibility(layer.id)"
                            (onClick)="workspace.setVisibility(layer.id, layer.visible === false)"
                        />
                        <p-button
                            [icon]="layer.locked ? 'pi pi-lock' : 'pi pi-lock-open'"
                            severity="secondary"
                            size="small"
                            [text]="true"
                            [ariaLabel]="(layer.locked ? t().unlockLayer : t().lockLayer) + ': ' + layer.name"
                            [attr.aria-pressed]="!!layer.locked"
                            [disabled]="!workspace.canSetLock(layer.id)"
                            (onClick)="workspace.setLock(layer.id, !layer.locked)"
                        />
                        <p-button
                            icon="pi pi-angle-up"
                            severity="secondary"
                            size="small"
                            [text]="true"
                            [ariaLabel]="t().moveLayerUp + ': ' + layer.name"
                            [disabled]="first || !workspace.canMoveLayer(layer.id, -1)"
                            (onClick)="workspace.moveLayer(layer.id, -1)"
                        />
                        <p-button
                            icon="pi pi-angle-down"
                            severity="secondary"
                            size="small"
                            [text]="true"
                            [ariaLabel]="t().moveLayerDown + ': ' + layer.name"
                            [disabled]="last || !workspace.canMoveLayer(layer.id, 1)"
                            (onClick)="workspace.moveLayer(layer.id, 1)"
                        />
                        <p-button icon="pi pi-trash" severity="secondary" size="small" [text]="true" [ariaLabel]="t().removeLayer + ': ' + layer.name" [disabled]="!workspace.canRemoveLayer(layer.id)" (onClick)="workspace.removeLayer(layer.id)" />
                    </div>
                }
                @if (workspace.layerHasContent() && workspace.relocationOptions().length) {
                    <div class="p-diagram-field">
                        <label class="p-diagram-field-label" [attr.for]="dialogId + '-relocate'">{{ t().relocateTo }}</label>
                        <p-select
                            size="small"
                            appendTo="body"
                            optionLabel="label"
                            optionValue="value"
                            [inputId]="dialogId + '-relocate'"
                            [options]="workspace.relocationOptions()"
                            [ngModel]="workspace.chosenRelocation()"
                            (onChange)="workspace.requestedRelocation.set($event.value)"
                        />
                    </div>
                }
                <div class="p-diagram-manager-row">
                    <input
                        pInputText
                        class="p-inputtext-sm"
                        [attr.aria-label]="t().layerName"
                        [placeholder]="t().newLayer"
                        [value]="workspace.draftValue('new-layer')"
                        (input)="workspace.setDraft('new-layer', $any($event.target).value)"
                        (keydown.enter)="workspace.addLayer()"
                    />
                    <p-button icon="pi pi-plus" severity="secondary" size="small" [ariaLabel]="t().addLayer" [pTooltip]="t().addLayer" tooltipPosition="left" [disabled]="!workspace.canAddLayer()" (onClick)="workspace.addLayer()" />
                </div>
                <div role="status" aria-live="polite">
                    @if (workspace.feedback()) {
                        <p-message size="small" variant="simple" severity="warn" [text]="workspace.feedback()" />
                    }
                </div>
            </div>
            <ng-template #footer>
                <p-button size="small" [label]="t().done" (onClick)="manageOpen.set(false)" />
            </ng-template>
        </p-dialog>
    `,
    changeDetection: ChangeDetectionStrategy.OnPush,
    encapsulation: ViewEncapsulation.None,
    providers: [DiagramUIStyle],
    host: { class: 'p-diagram-layers-ui', 'data-scope': 'diagramui', 'data-part': 'layers' }
})
export class DiagramLayersUI extends DiagramUIPart {
    readonly workspace = inject(DIAGRAM_WORKSPACE_CONTEXT);
    readonly manageOpen = signal(false);
    readonly dialogId = `p-diagram-layers-dialog-${++nextId}`;
    private readonly manageButton = viewChild<ElementRef<HTMLElement>>('manage');

    restoreFocus(): void {
        (this.manageButton()?.nativeElement.querySelector('button') as HTMLElement | null)?.focus();
    }
}

/**
 * Pages and layers together, with their own workspace context. Bind `activeLayerId`, `(pageChange)` and `(layerChange)` to the host's state.
 * To place Pages and Layers independently, use `diagramWorkspace` on the root instead.
 * @group Components
 */
@Component({
    selector: 'p-diagram-workspace-ui',
    exportAs: 'pDiagramWorkspaceUI',
    standalone: true,
    imports: [DiagramPagesUI, DiagramLayersUI],
    template: `
        <div class="p-diagram-workspace" role="group" [attr.aria-label]="t().workspace">
            <p-diagram-pages-ui [messages]="messages()" />
            <p-diagram-layers-ui [messages]="messages()" />
        </div>
    `,
    changeDetection: ChangeDetectionStrategy.OnPush,
    encapsulation: ViewEncapsulation.None,
    providers: [DiagramUIStyle, { provide: DIAGRAM_WORKSPACE_CONTEXT, useExisting: forwardRef(() => DiagramWorkspaceUI) }],
    host: { class: 'p-diagram-workspace-ui', 'data-scope': 'diagramui', 'data-part': 'workspace' }
})
export class DiagramWorkspaceUI extends DiagramWorkspaceModel {}
