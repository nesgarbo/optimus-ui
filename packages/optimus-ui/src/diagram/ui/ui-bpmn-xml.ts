import { booleanAttribute, ChangeDetectionStrategy, Component, computed, DestroyRef, effect, inject, input, output, signal, untracked, ViewEncapsulation } from '@angular/core';
import { ButtonModule } from '@openng/optimus-ui/button';
import { Textarea } from '@openng/optimus-ui/textarea';
import type { DiagramBpmnXmlImportState, DiagramBpmnXmlOptions, DiagramBpmnXmlReadOptions, DiagramBpmnXmlResult, DiagramSession, DiagramStore } from '@openng/optimus-ui/types/diagram';
import { DiagramBpmnXmlImportController } from '../core/bpmn-xml-import';
import { writeDiagramBpmnXml } from '../core/bpmn-xml-write';
import { DiagramUIStyle } from './style/diagramuistyle';
import { DiagramUIPart } from './ui-base';

/**
 * Optional, read-only export of a model as BPMN XML and the browser download of the result. It never changes a Store or its history: bind
 * `value` to a model snapshot, call `export()` for the result and `download()` to hand the file to the browser.
 * @group Components
 */
@Component({
    selector: 'p-diagram-bpmn-xml-export',
    exportAs: 'diagramBpmnXmlExport',
    standalone: true,
    template: '<ng-content />',
    changeDetection: ChangeDetectionStrategy.OnPush,
    encapsulation: ViewEncapsulation.None,
    providers: [DiagramUIStyle],
    host: { class: 'p-diagram-bpmn-xml-export', 'data-scope': 'diagramui', 'data-part': 'bpmn-xml-export' }
})
export class DiagramBpmnXmlExport extends DiagramUIPart {
    /**
     * The model (or a store snapshot) to write.
     * @group Props
     */
    readonly value = input<unknown>(undefined);
    /**
     * Writer options.
     * @group Props
     */
    readonly options = input<DiagramBpmnXmlOptions>({});
    /**
     * The name of the downloaded file.
     * @group Props
     */
    readonly filename = input('diagram.bpmn');
    /**
     * Emits the result of every export.
     * @group Emits
     */
    readonly exported = output<DiagramBpmnXmlResult>();
    /**
     * Emits when a download was requested; the browser owns the final save.
     * @group Emits
     */
    readonly downloaded = output<{ filename: string; bytes: number }>();

    /** The latest result. */
    readonly result = signal<DiagramBpmnXmlResult | null>(null);
    /** The reason the last download did not start. */
    readonly downloadError = signal('');

    /** Writes the value and publishes the result. */
    export(): DiagramBpmnXmlResult {
        const result = writeDiagramBpmnXml(this.value(), this.options());

        this.result.set(result);
        this.exported.emit(result);

        return result;
    }

    /** Writes the value and asks the browser to save it as a file. */
    download(): void {
        this.downloadError.set('');

        const result = this.export();

        if (result.ok === false) {
            this.downloadError.set('The model could not be written. Review the diagnostics.');

            return;
        }

        try {
            const url = URL.createObjectURL(new Blob([result.xml], { type: 'application/xml' }));
            const link = document.createElement('a');

            link.href = url;
            link.download = this.filename();
            link.click();
            setTimeout(() => URL.revokeObjectURL(url), 0);
            this.downloaded.emit({ filename: this.filename(), bytes: result.bytes });
        } catch {
            this.downloadError.set('The browser did not start the download.');
        }
    }
}

/**
 * The projected-control adapter of the XML import: text and file preparation of a detached candidate over a Store and a Session, with
 * preview, accept, cancel and the approval resolution. The Session keeps editing and approval authority.
 * @group Components
 */
@Component({
    selector: 'p-diagram-bpmn-xml-import',
    exportAs: 'diagramBpmnXmlImport',
    standalone: true,
    template: '<ng-content />',
    changeDetection: ChangeDetectionStrategy.OnPush,
    encapsulation: ViewEncapsulation.None,
    providers: [DiagramUIStyle],
    host: { class: 'p-diagram-bpmn-xml-import', 'data-scope': 'diagramui', 'data-part': 'bpmn-xml-import' }
})
export class DiagramBpmnXmlImport extends DiagramUIPart {
    readonly store = input.required<DiagramStore>();
    readonly session = input.required<DiagramSession>();
    readonly options = input<DiagramBpmnXmlReadOptions>({});
    readonly changed = output<DiagramBpmnXmlImportState>();

    readonly text = signal('');
    readonly fileError = signal('');
    readonly state = signal<DiagramBpmnXmlImportState>({ status: 'idle', diagnostics: [] });

    private controller?: DiagramBpmnXmlImportController;
    private stop = () => undefined as void;

    /** Whether the prepared candidate can be accepted under the current policy. */
    readonly canAccept = computed(() => {
        const s = this.state();

        if (s.status !== 'preview' || !s.candidate) return false;

        void this.store().revision;

        return this.session().connections.availability({ kind: 'notation', moduleId: 'bpmn', commands: [{ kind: 'replace-model', model: JSON.parse(JSON.stringify(s.candidate.model)) }] }).available;
    });

    constructor() {
        super();

        effect((onCleanup) => {
            const store = this.store();
            const session = this.session();

            untracked(() => {
                this.controller?.dispose();

                const controller = new DiagramBpmnXmlImportController(store, session);

                this.controller = controller;
                this.stop = controller.subscribe((state) => {
                    this.state.set(state);
                    this.changed.emit(state);
                });
                this.state.set({ status: 'idle', diagnostics: [] });
            });

            onCleanup(() => {
                this.stop();
                this.controller?.dispose();
                this.controller = undefined;
            });
        });

        inject(DestroyRef).onDestroy(() => this.controller?.dispose());
    }

    setText(value: string): void {
        this.controller?.cancel();
        this.text.set(value);
    }

    preview(): void {
        this.controller?.preview(this.text(), this.options());
    }

    accept(): void {
        this.controller?.accept();
    }

    cancel(): void {
        this.controller?.cancel();
    }

    resolve(accepted: boolean): void {
        const id = this.state().requestId;

        if (id) this.controller?.resolve(id, accepted);
    }

    /** Reads a local file (UTF-8 or BOM-marked UTF-16, at most 8 MiB) and prepares its candidate. */
    chooseFile(file: File): void {
        this.fileError.set('');

        if (file.size > 8_388_608) {
            this.fileError.set('The file exceeds the 8 MiB input ceiling.');

            return;
        }

        void this.controller?.load(async () => {
            const bytes = new Uint8Array(await file.arrayBuffer());
            const encoding = bytes[0] === 255 && bytes[1] === 254 ? 'utf-16le' : bytes[0] === 254 && bytes[1] === 255 ? 'utf-16be' : 'utf-8';
            const text = new TextDecoder(encoding, { fatal: true }).decode(bytes);

            this.text.set(text);

            return text;
        }, this.options());
    }
}

/**
 * The copied-style import panel: source controls, preview, accept, cancel and the diagnostics of the candidate. Bind `importer` to a
 * `p-diagram-bpmn-xml-import`; the panel creates no controller of its own.
 * @group Components
 */
@Component({
    selector: 'p-diagram-bpmn-xml-import-ui',
    exportAs: 'pDiagramBpmnXmlImportUI',
    standalone: true,
    imports: [ButtonModule, Textarea],
    template: `
        <div class="p-diagram-bpmn-xml">
            <input #file hidden type="file" accept=".bpmn,.xml,application/xml,text/xml" (change)="choose($event)" />
            <div class="p-diagram-actions">
                <p-button label="Choose a BPMN file" size="small" severity="secondary" [outlined]="true" [disabled]="importer().state().status === 'loading'" (onClick)="file.click()" />
                <p-button label="Preview" size="small" [disabled]="importer().state().status === 'loading'" (onClick)="importer().preview()" />
                <p-button label="Accept" size="small" [disabled]="!importer().canAccept()" (onClick)="importer().accept()" />
                <p-button label="Cancel" size="small" severity="secondary" [text]="true" (onClick)="importer().cancel()" />
            </div>
            <textarea pTextarea class="p-diagram-bpmn-xml-source" spellcheck="false" aria-label="BPMN XML" [value]="importer().text()" (input)="importer().setText($any($event.target).value)"></textarea>
            <p class="p-diagram-hint" role="status">{{ importer().state().status }}{{ importer().fileError() ? ' · ' + importer().fileError() : '' }}</p>
            @if (importer().state().diagnostics.length) {
                <ul class="p-diagram-bpmn-xml-diagnostics">
                    @for (item of importer().state().diagnostics; track $index) {
                        <li>{{ item.representation }} · {{ item.code }} · {{ item.message }}</li>
                    }
                </ul>
            }
        </div>
    `,
    changeDetection: ChangeDetectionStrategy.OnPush,
    encapsulation: ViewEncapsulation.None,
    providers: [DiagramUIStyle],
    host: { class: 'p-diagram-bpmn-xml-import-ui', 'data-scope': 'diagramui', 'data-part': 'bpmn-xml-import-ui' }
})
export class DiagramBpmnXmlImportUI extends DiagramUIPart {
    /**
     * The adapter whose candidate the panel shows.
     * @group Props
     */
    readonly importer = input.required<DiagramBpmnXmlImport>();
    readonly compact = input(false, { transform: booleanAttribute });

    protected choose(event: Event): void {
        const input = event.target as HTMLInputElement;
        const file = input.files?.[0];

        input.value = '';

        if (file) this.importer().chooseFile(file);
    }
}
