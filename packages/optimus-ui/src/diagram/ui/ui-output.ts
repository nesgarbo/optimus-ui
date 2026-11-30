import { ChangeDetectionStrategy, Component, computed, Directive, effect, forwardRef, inject, InjectionToken, input, signal, untracked, viewChild, ViewEncapsulation } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ButtonModule } from '@openng/optimus-ui/button';
import { ColorPicker } from '@openng/optimus-ui/colorpicker';
import { Fieldset } from '@openng/optimus-ui/fieldset';
import { Message } from '@openng/optimus-ui/message';
import { Select } from '@openng/optimus-ui/select';
import { SelectButton } from '@openng/optimus-ui/selectbutton';
import type { DiagramExportDiagnostic, DiagramPrintOptions, DiagramRasterOptions } from '@openng/optimus-ui/types/diagram';
import { DiagramContextPart } from './ui-base';
import { DiagramUIStyle } from './style/diagramuistyle';
import { DiagramPrint, DiagramRasterExport, DiagramSvgExport, type DiagramOutputExportOptions } from './ui-export';
import type { DiagramRenderedExportSource } from '@openng/optimus-ui/types/diagram';
import type { DiagramDownloaded, DiagramOutputFormat, DiagramOutputScope, DiagramPrintState } from './ui-types';

const PAPERS = { a4: { widthMm: 210, heightMm: 297 }, letter: { widthMm: 215.9, heightMm: 279.4 } } as const;
const OPAQUE = /^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/;

/**
 * The state of the output panel: format, scope, scale, background, color scheme and print settings, and the three transports that do the work.
 * Core and the transports keep the export authority; the model only chooses the options they receive and reports their outcome.
 */
@Directive({ standalone: true })
export abstract class DiagramOutputModel extends DiagramContextPart {
    readonly baseOptions = input<DiagramOutputExportOptions>({});
    /** An explicit rendered viewport source; without one the export is detached and works from the model alone. */
    readonly source = input<DiagramRenderedExportSource | undefined>(undefined);
    readonly filename = input('diagram');

    readonly format = signal<DiagramOutputFormat>('svg');
    readonly scope = signal<DiagramOutputScope>('page');
    readonly scale = signal(1);
    /** Unset keeps `baseOptions.background`, or the themed export canvas. A user choice overrides the base background. */
    readonly background = signal<string | undefined>(undefined);
    /** Synchronized to `baseOptions.colorScheme`, including its removal. Follow app (`undefined`) omits the key. */
    readonly colorScheme = signal<'light' | 'dark' | undefined>(undefined);
    readonly paper = signal<'a4' | 'letter'>('a4');
    readonly orientation = signal<'portrait' | 'landscape'>('portrait');
    readonly status = signal('');
    readonly diagnostics = signal<readonly DiagramExportDiagnostic[]>([]);
    readonly downloadPage = signal('');

    // Transport queries belong to this scope; sections never create controllers.
    readonly svgExport = viewChild(DiagramSvgExport);
    readonly rasterExport = viewChild(DiagramRasterExport);
    readonly printExport = viewChild(DiagramPrint);

    readonly transportsReady = computed(() => !!this.svgExport() && !!this.rasterExport() && !!this.printExport());
    readonly busy = computed(() => !!this.svgExport()?.busy() || !!this.rasterExport()?.busy() || this.printState() === 'preparing');
    readonly printState = computed<DiagramPrintState>(() => this.printExport()?.state() ?? 'idle');
    readonly printError = computed(() => this.printExport()?.error() ?? '');
    readonly canCancel = computed(() => this.busy() || this.printState() === 'ready' || this.printState() === 'requested');

    readonly model = computed(() => this.diagram.model());
    readonly pageId = computed(() => this.diagram.interaction().pageId);
    readonly selectedIds = computed(() => this.diagram.interaction().selectedIds);
    readonly pageOptions = computed(() => this.model().pages.map((page) => ({ label: page.name, value: page.id })));
    /** The page an SVG download writes: the chosen one when all pages are the scope, else the current page. */
    readonly chosenDownloadPage = computed(() => {
        if (this.scope() !== 'all') return this.pageId();

        const options = this.pageOptions();

        return options.find((option) => option.value === this.downloadPage())?.value ?? options.find((option) => option.value === this.pageId())?.value ?? options[0]?.value ?? '';
    });

    readonly formatChoices = computed<{ label: string; value: DiagramOutputFormat }[]>(() => [
        { label: this.t().formatSvg, value: 'svg' },
        { label: this.t().formatPng, value: 'png' },
        { label: this.t().formatJpeg, value: 'jpeg' },
        { label: this.t().formatPrint, value: 'print' }
    ]);
    readonly outputScopeChoices = computed<{ label: string; value: DiagramOutputScope; disabled?: boolean }[]>(() => {
        const single = this.format() === 'png' || this.format() === 'jpeg';

        return [
            { label: this.t().scopePage, value: 'page' },
            { label: this.t().scopeSelection, value: 'selection', disabled: !this.selectedIds().length },
            { label: this.t().scopeAll, value: 'all', disabled: single }
        ];
    });
    readonly scaleChoices = [1, 2, 3, 4].map((value) => ({ label: `${value}x`, value }));
    readonly backgroundChoices = computed<{ label: string; value: string | undefined }[]>(() => [
        { label: this.t().canvasDefault, value: undefined },
        { label: this.t().backgroundWhite, value: '#ffffff' },
        { label: this.t().backgroundBlack, value: '#000000' },
        { label: this.t().backgroundTransparent, value: 'transparent' }
    ]);
    readonly colorSchemeChoices = computed<{ label: string; value: 'light' | 'dark' | undefined }[]>(() => [
        { label: this.t().followApp, value: undefined },
        { label: this.t().light, value: 'light' },
        { label: this.t().dark, value: 'dark' }
    ]);
    readonly paperChoices = [
        { label: 'A4', value: 'a4' },
        { label: 'Letter', value: 'letter' }
    ];
    readonly orientationChoices = computed(() => [
        { label: this.t().portrait, value: 'portrait' },
        { label: this.t().landscape, value: 'landscape' }
    ]);

    /** The export options the transports receive. */
    readonly options = computed<DiagramOutputExportOptions>(() => {
        const out: DiagramOutputExportOptions = { ...this.baseOptions(), scale: this.scale() };
        const scope = this.scope();
        const background = this.background();
        const colorScheme = this.colorScheme();

        if (scope === 'all') out.pageIds = this.model().pages.map((page) => page.id);
        else out.pageIds = [this.pageId()];

        if (scope === 'selection') out.selection = { ids: this.selectedIds(), descendants: true, edges: 'between-selected' };

        if (background !== undefined) out.background = background;

        if (colorScheme) out.colorScheme = colorScheme;
        else delete out.colorScheme;

        return out;
    });
    readonly rasterOptions = computed<DiagramRasterOptions>(() => {
        const format = this.format() === 'jpeg' ? 'jpeg' : 'png';
        const background = this.background() ?? this.baseOptions().background;

        // PNG keeps the background of the scene; JPEG has no transparency, so it needs an opaque color.
        return format === 'jpeg' ? { format, background: background && OPAQUE.test(background) ? background : '#ffffff' } : { format, ...(this.background() ? { background: this.background() } : {}) };
    });
    readonly printOptions = computed<Required<Pick<DiagramPrintOptions, 'paper' | 'orientation' | 'marginsMm' | 'mode'>>>(() => ({
        paper: PAPERS[this.paper()],
        orientation: this.orientation(),
        marginsMm: { top: 10, right: 10, bottom: 10, left: 10 },
        mode: 'fit'
    }));
    /** The file the output writes: the filename plus the extension of the format, and the page when all pages are the scope. */
    readonly outputFilename = computed(() => {
        const extension = this.format() === 'svg' ? 'svg' : this.format() === 'png' ? 'png' : 'jpg';
        const suffix = this.format() === 'svg' && this.scope() === 'all' ? `-${this.chosenDownloadPage()}` : '';

        return `${this.filename()}${suffix}.${extension}`;
    });

    constructor() {
        super();

        // The color scheme follows the base options, including their removal.
        effect(() => {
            const scheme = this.baseOptions().colorScheme;

            untracked(() => this.colorScheme.set(scheme));
        });

        // A scope that is no longer possible falls back to the page.
        effect(() => {
            const scope = this.scope();
            const choice = this.outputScopeChoices().find((option) => option.value === scope);

            if (choice?.disabled) untracked(() => this.scope.set('page'));
        });

        // A change of what is exported invalidates the prepared output.
        effect(() => {
            this.options();
            this.rasterOptions();
            this.printOptions();
            this.model();
            this.format();

            untracked(() => this.invalidate());
        });
    }

    async createOutput(): Promise<void> {
        this.status.set('');
        this.diagnostics.set([]);

        const format = this.format();

        if (format === 'print') this.status.set(this.t().printPreparing);

        const result = format === 'svg' ? await this.svgExport()?.export() : format === 'print' ? await this.printExport()?.prepare() : await this.rasterExport()?.export();

        if (!result) return;

        this.diagnostics.set(result.diagnostics);
        this.status.set(result.ok === true ? this.t().outputReady : this.fill(this.t().outputFailed, { reason: result.diagnostics[0]?.message ?? '' }));
    }

    async downloadOutput(): Promise<void> {
        const format = this.format();

        if (format === 'print') {
            this.openPrintPreview();

            return;
        }

        if (format === 'svg') await this.svgExport()?.download(this.chosenDownloadPage());
        else await this.rasterExport()?.download();

        const error = (format === 'svg' ? this.svgExport() : this.rasterExport())?.downloadError();

        if (error) this.status.set(this.fill(this.t().outputFailed, { reason: error }));
    }

    cancelOutput(): void {
        this.svgExport()?.cancel();
        this.rasterExport()?.cancel();
        this.printExport()?.cancel();
        this.status.set(this.t().cancelled);
    }

    /** Requests the browser dialog. Call it directly from a click. */
    openPrintPreview(): void {
        this.printExport()?.print();
    }

    setFormat(format: DiagramOutputFormat): void {
        this.format.set(format);

        // A single-image output cannot cover all pages.
        if ((format === 'png' || format === 'jpeg') && this.scope() === 'all') this.scope.set('page');

        this.status.set('');
    }

    setScope(scope: DiagramOutputScope): void {
        if (this.outputScopeChoices().find((option) => option.value === scope)?.disabled) return;

        this.scope.set(scope);
    }

    cancel = (): void => this.cancelOutput();
    create = (): Promise<void> => this.createOutput();
    download = (): Promise<void> => this.downloadOutput();

    downloaded(event: DiagramDownloaded): void {
        this.status.set(this.fill(this.t().downloadedFile, { filename: event.filename }));
    }

    printRequested(): void {
        this.status.set(this.t().printRequested);
    }

    printClosed(): void {
        this.status.set(this.t().printClosed);
    }

    private invalidate(): void {
        const print = this.printExport();

        if (print && (print.state() === 'ready' || print.state() === 'error')) print.cancel();

        this.svgExport()?.result.set(null);
        this.rasterExport()?.result.set(null);
    }
}

/** What the output parts read: supplied by the host or the complete panel. */
export const DIAGRAM_OUTPUT_CONTEXT = new InjectionToken<DiagramOutputModel>('DIAGRAM_OUTPUT_CONTEXT');

/**
 * The public output scope: one set of runtime transports (SVG, raster, print) and replaceable presentation. Project the output parts into it.
 * @group Components
 */
@Component({
    selector: 'p-diagram-output-host',
    exportAs: 'pDiagramOutputHost',
    standalone: true,
    imports: [DiagramSvgExport, DiagramRasterExport, DiagramPrint],
    template: `
        <p-diagram-svg-export [value]="model()" [options]="options()" [source]="source()" [filename]="outputFilename()" (downloaded)="downloaded($event)" />
        <p-diagram-raster-export [value]="model()" [options]="options()" [source]="source()" [raster]="rasterOptions()" [filename]="outputFilename()" (downloaded)="downloaded($event)" />
        <p-diagram-print [value]="model()" [options]="options()" [source]="source()" [printOptions]="printOptions()" (requested)="printRequested()" (closed)="printClosed()" />
        <ng-content />
    `,
    changeDetection: ChangeDetectionStrategy.OnPush,
    encapsulation: ViewEncapsulation.None,
    providers: [DiagramUIStyle, { provide: DIAGRAM_OUTPUT_CONTEXT, useExisting: forwardRef(() => DiagramOutputHost) }],
    host: { class: 'p-diagram-output-host', 'data-scope': 'diagramui', 'data-part': 'output-host' }
})
export class DiagramOutputHost extends DiagramOutputModel {}

/**
 * Format and scope.
 * @group Components
 */
@Component({
    selector: 'p-diagram-output-format-scope-ui',
    exportAs: 'pDiagramOutputFormatScopeUI',
    standalone: true,
    imports: [FormsModule, SelectButton, Select],
    template: `
        <div class="p-diagram-field">
            <span class="p-diagram-field-label" [attr.id]="id + '-format'">{{ t().format }}</span>
            <p-selectbutton size="small" optionLabel="label" optionValue="value" [options]="output.formatChoices()" [ngModel]="output.format()" [allowEmpty]="false" [ariaLabelledBy]="id + '-format'" (onChange)="output.setFormat($event.value)" />
        </div>
        <div class="p-diagram-field">
            <label class="p-diagram-field-label" [attr.for]="id + '-scope'">{{ t().scope }}</label>
            <p-select
                size="small"
                appendTo="body"
                optionLabel="label"
                optionValue="value"
                optionDisabled="disabled"
                [inputId]="id + '-scope'"
                [options]="output.outputScopeChoices()"
                [ngModel]="output.scope()"
                (onChange)="output.setScope($event.value)"
            />
        </div>
        @if (output.format() === 'svg' && output.scope() === 'all') {
            <div class="p-diagram-field">
                <label class="p-diagram-field-label" [attr.for]="id + '-page'">{{ t().downloadPage }}</label>
                <p-select size="small" appendTo="body" optionLabel="label" optionValue="value" [inputId]="id + '-page'" [options]="output.pageOptions()" [ngModel]="output.chosenDownloadPage()" (onChange)="output.downloadPage.set($event.value)" />
            </div>
        }
    `,
    changeDetection: ChangeDetectionStrategy.OnPush,
    encapsulation: ViewEncapsulation.None,
    providers: [DiagramUIStyle],
    host: { class: 'p-diagram-output-format-scope-ui', 'data-scope': 'diagramui', 'data-part': 'output-format-scope' }
})
export class DiagramOutputFormatScopeUI extends DiagramContextPart {
    readonly output = inject(DIAGRAM_OUTPUT_CONTEXT);
    protected readonly id = `p-diagram-output-${Math.random().toString(36).slice(2, 8)}`;
}

/**
 * Scale, color scheme and background.
 * @group Components
 */
@Component({
    selector: 'p-diagram-output-export-settings-ui',
    exportAs: 'pDiagramOutputExportSettingsUI',
    standalone: true,
    imports: [FormsModule, Select, SelectButton, ColorPicker],
    template: `
        <div class="p-diagram-field">
            <label class="p-diagram-field-label" [attr.for]="id + '-scale'">{{ t().scale }}</label>
            <p-select size="small" appendTo="body" optionLabel="label" optionValue="value" [inputId]="id + '-scale'" [options]="output.scaleChoices" [ngModel]="output.scale()" (onChange)="output.scale.set($event.value)" />
        </div>
        <div class="p-diagram-field">
            <span class="p-diagram-field-label" [attr.id]="id + '-scheme'">{{ t().colorScheme }}</span>
            <p-selectbutton
                size="small"
                optionLabel="label"
                optionValue="value"
                [options]="output.colorSchemeChoices()"
                [ngModel]="output.colorScheme()"
                [allowEmpty]="false"
                [ariaLabelledBy]="id + '-scheme'"
                (onChange)="output.colorScheme.set($event.value)"
            />
        </div>
        <div class="p-diagram-field">
            <label class="p-diagram-field-label" [attr.for]="id + '-background'">{{ t().background }}</label>
            <div class="p-diagram-group">
                <p-select size="small" appendTo="body" optionLabel="label" optionValue="value" [inputId]="id + '-background'" [options]="output.backgroundChoices()" [ngModel]="output.background()" (onChange)="output.background.set($event.value)" />
                <p-colorpicker format="hex" appendTo="body" [ngModel]="swatch()" [ariaLabel]="t().background" (onChange)="pick($event.value)" />
            </div>
        </div>
    `,
    changeDetection: ChangeDetectionStrategy.OnPush,
    encapsulation: ViewEncapsulation.None,
    providers: [DiagramUIStyle],
    host: { class: 'p-diagram-output-export-settings-ui', 'data-scope': 'diagramui', 'data-part': 'output-export-settings' }
})
export class DiagramOutputExportSettingsUI extends DiagramContextPart {
    readonly output = inject(DIAGRAM_OUTPUT_CONTEXT);
    protected readonly id = `p-diagram-output-${Math.random().toString(36).slice(2, 8)}`;
    protected readonly swatch = computed(() => {
        const background = this.output.background();

        return background && /^#[0-9a-f]{6}$/i.test(background) ? background : '#ffffff';
    });

    protected pick(value: unknown): void {
        const text = typeof value === 'string' ? value : '';

        if (text) this.output.background.set(text.startsWith('#') ? text : `#${text}`);
    }
}

/**
 * Paper and orientation, for the print format.
 * @group Components
 */
@Component({
    selector: 'p-diagram-output-print-settings-ui',
    exportAs: 'pDiagramOutputPrintSettingsUI',
    standalone: true,
    imports: [FormsModule, Select, SelectButton],
    template: `
        @if (output.format() === 'print') {
            <div class="p-diagram-field">
                <label class="p-diagram-field-label" [attr.for]="id + '-paper'">{{ t().paper }}</label>
                <p-select size="small" appendTo="body" optionLabel="label" optionValue="value" [inputId]="id + '-paper'" [options]="output.paperChoices" [ngModel]="output.paper()" (onChange)="output.paper.set($event.value)" />
            </div>
            <div class="p-diagram-field">
                <span class="p-diagram-field-label" [attr.id]="id + '-orientation'">{{ t().orientation }}</span>
                <p-selectbutton
                    size="small"
                    optionLabel="label"
                    optionValue="value"
                    [options]="output.orientationChoices()"
                    [ngModel]="output.orientation()"
                    [allowEmpty]="false"
                    [ariaLabelledBy]="id + '-orientation'"
                    (onChange)="output.orientation.set($event.value)"
                />
            </div>
        }
    `,
    changeDetection: ChangeDetectionStrategy.OnPush,
    encapsulation: ViewEncapsulation.None,
    providers: [DiagramUIStyle],
    host: { class: 'p-diagram-output-print-settings-ui', 'data-scope': 'diagramui', 'data-part': 'output-print-settings' }
})
export class DiagramOutputPrintSettingsUI extends DiagramContextPart {
    readonly output = inject(DIAGRAM_OUTPUT_CONTEXT);
    protected readonly id = `p-diagram-output-${Math.random().toString(36).slice(2, 8)}`;
}

/**
 * Create, download, request the browser print and cancel.
 * @group Components
 */
@Component({
    selector: 'p-diagram-output-actions-ui',
    exportAs: 'pDiagramOutputActionsUI',
    standalone: true,
    imports: [ButtonModule],
    template: `
        <div class="p-diagram-group" role="group" [attr.aria-label]="t().output">
            <p-button icon="pi pi-cog" severity="secondary" size="small" [label]="t().create" [disabled]="output.busy()" (onClick)="output.createOutput()" />
            @if (output.format() === 'print') {
                <p-button icon="pi pi-print" severity="secondary" size="small" [text]="true" [label]="t().print" [disabled]="output.printState() !== 'ready'" (onClick)="output.openPrintPreview()" />
            } @else {
                <p-button icon="pi pi-download" severity="secondary" size="small" [text]="true" [label]="t().download" [disabled]="output.busy()" (onClick)="output.downloadOutput()" />
            }
            @if (output.canCancel()) {
                <p-button icon="pi pi-times" severity="secondary" size="small" [text]="true" [label]="t().cancel" (onClick)="output.cancelOutput()" />
            }
        </div>
    `,
    changeDetection: ChangeDetectionStrategy.OnPush,
    encapsulation: ViewEncapsulation.None,
    providers: [DiagramUIStyle],
    host: { class: 'p-diagram-output-actions-ui', 'data-scope': 'diagramui', 'data-part': 'output-actions' }
})
export class DiagramOutputActionsUI extends DiagramContextPart {
    readonly output = inject(DIAGRAM_OUTPUT_CONTEXT);
}

/**
 * The outcome of the output, the print error and, on request, the diagnostics.
 * @group Components
 */
@Component({
    selector: 'p-diagram-output-status-ui',
    exportAs: 'pDiagramOutputStatusUI',
    standalone: true,
    imports: [Message, Fieldset],
    template: `
        <div role="status" aria-live="polite" class="p-diagram-live">
            @if (output.status()) {
                <p-message size="small" variant="simple" [severity]="output.printState() === 'error' ? 'error' : 'secondary'" [text]="output.status()" />
            }
        </div>
        @if (output.printError()) {
            <p-message role="alert" size="small" severity="error" [text]="output.printError()" />
        }
        @if (output.diagnostics().length) {
            <p-fieldset class="p-diagram-section" [legend]="t().diagnostics" [toggleable]="true" [collapsed]="true">
                <ul class="p-diagram-ui-diagnostics">
                    @for (item of output.diagnostics(); track $index) {
                        <li [attr.data-severity]="item.severity">{{ item.message }}</li>
                    }
                </ul>
            </p-fieldset>
        }
    `,
    changeDetection: ChangeDetectionStrategy.OnPush,
    encapsulation: ViewEncapsulation.None,
    providers: [DiagramUIStyle],
    host: { class: 'p-diagram-output-status-ui', 'data-scope': 'diagramui', 'data-part': 'output-status' }
})
export class DiagramOutputStatusUI extends DiagramContextPart {
    readonly output = inject(DIAGRAM_OUTPUT_CONTEXT);
}

/**
 * The complete output panel. It provides its own model and transports: do not nest another output host around it.
 * @group Components
 */
@Component({
    selector: 'p-diagram-output-ui',
    exportAs: 'pDiagramOutputUI',
    standalone: true,
    imports: [DiagramSvgExport, DiagramRasterExport, DiagramPrint, Fieldset, DiagramOutputFormatScopeUI, DiagramOutputActionsUI, DiagramOutputExportSettingsUI, DiagramOutputPrintSettingsUI, DiagramOutputStatusUI],
    template: `
        <p-diagram-svg-export [value]="model()" [options]="options()" [source]="source()" [filename]="outputFilename()" (downloaded)="downloaded($event)" />
        <p-diagram-raster-export [value]="model()" [options]="options()" [source]="source()" [raster]="rasterOptions()" [filename]="outputFilename()" (downloaded)="downloaded($event)" />
        <p-diagram-print [value]="model()" [options]="options()" [source]="source()" [printOptions]="printOptions()" (requested)="printRequested()" (closed)="printClosed()" />
        <div class="p-diagram-output-body" role="group" [attr.aria-label]="t().output">
            <div class="p-diagram-row">
                <p-diagram-output-format-scope-ui [messages]="messages()" />
                <p-diagram-output-actions-ui [messages]="messages()" />
            </div>
            <p-fieldset class="p-diagram-section" [legend]="t().output" [toggleable]="true" [collapsed]="true">
                <p-diagram-output-export-settings-ui [messages]="messages()" />
                <p-diagram-output-print-settings-ui [messages]="messages()" />
            </p-fieldset>
            <p-diagram-output-status-ui [messages]="messages()" />
        </div>
    `,
    changeDetection: ChangeDetectionStrategy.OnPush,
    encapsulation: ViewEncapsulation.None,
    providers: [DiagramUIStyle, { provide: DIAGRAM_OUTPUT_CONTEXT, useExisting: forwardRef(() => DiagramOutputUI) }],
    host: { class: 'p-diagram-output-ui', 'data-scope': 'diagramui', 'data-part': 'output' }
})
export class DiagramOutputUI extends DiagramOutputModel {}
