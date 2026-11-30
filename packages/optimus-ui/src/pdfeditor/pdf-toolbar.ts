import { ChangeDetectionStrategy, Component, computed, inject, ViewEncapsulation } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Bind } from '@openng/optimus-ui/bind';
import { ButtonModule } from '@openng/optimus-ui/button';
import { ColorPicker } from '@openng/optimus-ui/colorpicker';
import { Divider } from '@openng/optimus-ui/divider';
import { Select } from '@openng/optimus-ui/select';
import { SelectButton } from '@openng/optimus-ui/selectbutton';
import { Tooltip } from '@openng/optimus-ui/tooltip';
import type { PdfEditorMessages, PdfFontFamily, PdfTool } from '@openng/optimus-ui/types/pdfeditor';
import { PDF_EDITOR } from './pdf-context';

const TOOLS: { tool: PdfTool; icon: string }[] = [
    { tool: 'select', icon: 'pi pi-arrow-up-left' },
    { tool: 'text', icon: 'pi pi-align-left' },
    { tool: 'highlight', icon: 'pi pi-palette' },
    { tool: 'rectangle', icon: 'pi pi-stop' },
    { tool: 'ellipse', icon: 'pi pi-circle' },
    { tool: 'line', icon: 'pi pi-minus' },
    { tool: 'arrow', icon: 'pi pi-arrow-up-right' },
    { tool: 'draw', icon: 'pi pi-pencil' },
    { tool: 'image', icon: 'pi pi-image' },
    { tool: 'signature', icon: 'pi pi-user-edit' }
];

const ZOOM_STEPS = [0.25, 0.5, 0.75, 1, 1.25, 1.5, 2, 3, 4, 5];
const WIDTHS = [1, 2, 3, 4, 6, 8].map((value) => ({ value, label: `${value} pt` }));
const SIZES = [8, 10, 12, 14, 16, 18, 24, 32, 48].map((value) => ({ value, label: String(value) }));
const FONTS: { value: PdfFontFamily; label: string }[] = [
    { value: 'helvetica', label: 'Helvetica' },
    { value: 'times', label: 'Times' },
    { value: 'courier', label: 'Courier' }
];

/**
 * The toolbar of the PDF editor: page and zoom controls, the drawing tools with their properties, history, page operations and save.
 * It holds no state of its own; everything it shows and does belongs to the editor.
 *
 * @group Components
 */
@Component({
    selector: 'p-pdfeditor-toolbar',
    standalone: true,
    imports: [FormsModule, Bind, ButtonModule, ColorPicker, Divider, Select, SelectButton, Tooltip],
    template: `
        <div [class]="ctx.cx('toolbar')" role="toolbar" data-scope="pdfeditor" data-part="toolbar" [attr.aria-label]="text().toolbar" [pBind]="ctx.ptm('toolbar')">
            <div [class]="ctx.cx('toolbarGroup')">
                @if (ctx.sidebar()) {
                    <p-button
                        icon="pi pi-th-large"
                        [text]="!ctx.sidebarOpen()"
                        [outlined]="ctx.sidebarOpen()"
                        [severity]="ctx.sidebarOpen() ? 'primary' : 'secondary'"
                        size="small"
                        [ariaLabel]="text().thumbnails"
                        [pTooltip]="text().thumbnails"
                        tooltipPosition="bottom"
                        [attr.aria-pressed]="ctx.sidebarOpen()"
                        (onClick)="ctx.sidebarOpen.set(!ctx.sidebarOpen())"
                    />
                }
                <p-button
                    icon="pi pi-chevron-left"
                    severity="secondary"
                    [text]="true"
                    size="small"
                    [ariaLabel]="text().previousPage"
                    [pTooltip]="text().previousPage"
                    tooltipPosition="bottom"
                    [disabled]="ctx.pageIndex() <= 0"
                    (onClick)="ctx.goTo(ctx.pageIndex() - 1)"
                />
                <span [class]="ctx.cx('status')" aria-live="polite">{{ ctx.pages().length ? ctx.pageIndex() + 1 : 0 }} / {{ ctx.pages().length }}</span>
                <p-button
                    icon="pi pi-chevron-right"
                    severity="secondary"
                    [text]="true"
                    size="small"
                    [ariaLabel]="text().nextPage"
                    [pTooltip]="text().nextPage"
                    tooltipPosition="bottom"
                    [disabled]="ctx.pageIndex() >= ctx.pages().length - 1"
                    (onClick)="ctx.goTo(ctx.pageIndex() + 1)"
                />
            </div>
            <p-divider layout="vertical" [class]="ctx.cx('divider')" />
            <div [class]="ctx.cx('toolbarGroup')">
                <p-button icon="pi pi-search-minus" severity="secondary" [text]="true" size="small" [ariaLabel]="text().zoomOut" [pTooltip]="text().zoomOut" tooltipPosition="bottom" (onClick)="ctx.zoomOut()" />
                <p-select [options]="zoomOptions()" optionLabel="label" optionValue="value" size="small" [ariaLabel]="text().zoomLevel" appendTo="body" [class]="ctx.cx('zoom')" [ngModel]="ctx.scale()" (ngModelChange)="ctx.zoomTo($event)" />
                <p-button icon="pi pi-search-plus" severity="secondary" [text]="true" size="small" [ariaLabel]="text().zoomIn" [pTooltip]="text().zoomIn" tooltipPosition="bottom" (onClick)="ctx.zoomIn()" />
                <p-button icon="pi pi-arrows-h" severity="secondary" [text]="true" size="small" [ariaLabel]="text().fitWidth" [pTooltip]="text().fitWidth" tooltipPosition="bottom" (onClick)="ctx.fitWidth()" />
            </div>
            @if (!ctx.readonly()) {
                <p-divider layout="vertical" [class]="ctx.cx('divider')" />
                <div [class]="ctx.cx('toolbarGroup')" role="group" [attr.aria-label]="text().tool">
                    <p-selectbutton [options]="toolOptions()" optionLabel="label" optionValue="tool" size="small" [allowEmpty]="false" [ngModel]="ctx.tool()" (ngModelChange)="ctx.setTool($event)">
                        <ng-template #item let-item>
                            <i [class]="item.icon" role="img" [attr.aria-label]="item.label" [pTooltip]="item.label" tooltipPosition="bottom"></i>
                        </ng-template>
                    </p-selectbutton>
                </div>
                <div [class]="ctx.cx('toolbarGroup')">
                    <p-colorpicker [ngModel]="ctx.color()" appendTo="body" [pTooltip]="text().colour" tooltipPosition="bottom" [attr.aria-label]="text().colour" (ngModelChange)="ctx.setColor($event)" />
                    <p-select
                        [options]="widths"
                        optionLabel="label"
                        optionValue="value"
                        size="small"
                        [ariaLabel]="text().lineWidth"
                        [pTooltip]="text().lineWidth"
                        tooltipPosition="bottom"
                        appendTo="body"
                        [ngModel]="ctx.strokeWidth()"
                        (ngModelChange)="ctx.strokeWidth.set($event)"
                    />
                    <p-select
                        [options]="sizes"
                        optionLabel="label"
                        optionValue="value"
                        size="small"
                        [ariaLabel]="text().fontSize"
                        [pTooltip]="text().fontSize"
                        tooltipPosition="bottom"
                        appendTo="body"
                        [ngModel]="ctx.fontSize()"
                        (ngModelChange)="ctx.setFontSize($event)"
                    />
                    <p-select
                        [options]="fonts"
                        optionLabel="label"
                        optionValue="value"
                        size="small"
                        [ariaLabel]="text().font"
                        [pTooltip]="text().font"
                        tooltipPosition="bottom"
                        appendTo="body"
                        [ngModel]="ctx.fontFamily()"
                        (ngModelChange)="ctx.setFontFamily($event)"
                    />
                </div>
                <p-divider layout="vertical" [class]="ctx.cx('divider')" />
                <div [class]="ctx.cx('toolbarGroup')">
                    <p-button icon="pi pi-undo" severity="secondary" [text]="true" size="small" [ariaLabel]="text().undo" [pTooltip]="text().undo" tooltipPosition="bottom" [disabled]="!ctx.canUndo()" (onClick)="ctx.undo()" />
                    <p-button icon="pi pi-undo p-pdfeditor-icon-flip" severity="secondary" [text]="true" size="small" [ariaLabel]="text().redo" [pTooltip]="text().redo" tooltipPosition="bottom" [disabled]="!ctx.canRedo()" (onClick)="ctx.redo()" />
                    <p-button
                        icon="pi pi-times"
                        severity="secondary"
                        [text]="true"
                        size="small"
                        [ariaLabel]="text().deleteSelected"
                        [pTooltip]="text().deleteSelected"
                        tooltipPosition="bottom"
                        [disabled]="!ctx.selectedId()"
                        (onClick)="ctx.removeSelected()"
                    />
                </div>
                <p-divider layout="vertical" [class]="ctx.cx('divider')" />
                <div [class]="ctx.cx('toolbarGroup')">
                    <p-button
                        icon="pi pi-refresh"
                        severity="secondary"
                        [text]="true"
                        size="small"
                        [ariaLabel]="text().rotatePage"
                        [pTooltip]="text().rotatePage"
                        tooltipPosition="bottom"
                        [disabled]="!ctx.pages().length"
                        (onClick)="ctx.rotateCurrentPage(90)"
                    />
                    <p-button
                        icon="pi pi-file-plus"
                        severity="secondary"
                        [text]="true"
                        size="small"
                        [ariaLabel]="text().addBlankPage"
                        [pTooltip]="text().addBlankPage"
                        tooltipPosition="bottom"
                        [disabled]="!ctx.pages().length"
                        (onClick)="ctx.addBlankPage()"
                    />
                    <p-button
                        icon="pi pi-file-import"
                        severity="secondary"
                        [text]="true"
                        size="small"
                        [ariaLabel]="text().mergePdf"
                        [pTooltip]="text().mergePdf"
                        tooltipPosition="bottom"
                        [disabled]="!ctx.pages().length"
                        (onClick)="ctx.pickDocument()"
                    />
                    <p-button
                        icon="pi pi-trash"
                        severity="secondary"
                        [text]="true"
                        size="small"
                        [ariaLabel]="text().deletePage"
                        [pTooltip]="text().deletePage"
                        tooltipPosition="bottom"
                        [disabled]="ctx.pages().length < 2"
                        (onClick)="ctx.deleteCurrentPage()"
                    />
                </div>
            }
            <div [class]="ctx.cx('toolbarEnd')">
                <p-button icon="pi pi-download" [label]="text().save" size="small" [ariaLabel]="text().save" [disabled]="!ctx.pages().length" (onClick)="ctx.download()" />
            </div>
        </div>
    `,
    changeDetection: ChangeDetectionStrategy.OnPush,
    encapsulation: ViewEncapsulation.None,
    host: { style: 'display: contents' }
})
export class PdfToolbar {
    protected readonly ctx = inject(PDF_EDITOR);

    protected readonly text = this.ctx.text;
    protected readonly widths = WIDTHS;
    protected readonly sizes = SIZES;
    protected readonly fonts = FONTS;

    protected readonly toolOptions = computed(() => TOOLS.map((t) => ({ tool: t.tool, icon: t.icon, label: this.text()[('tool' + t.tool.charAt(0).toUpperCase() + t.tool.slice(1)) as keyof PdfEditorMessages] })));

    /** The usual zoom steps, with the current one among them when it is not one. */
    protected readonly zoomOptions = computed(() => {
        const current = this.ctx.scale();
        const steps = ZOOM_STEPS.some((s) => Math.abs(s - current) < 0.001) ? ZOOM_STEPS : [...ZOOM_STEPS, current].sort((a, b) => a - b);

        return steps.map((value) => ({ value, label: `${Math.round(value * 100)}%` }));
    });
}
