import { ChangeDetectionStrategy, Component, DestroyRef, computed, effect, inject, signal, viewChild } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { DiagramBpmnXmlImportController, DiagramCommandButton, DiagramIdentity, DiagramModule, DiagramRoot, createDiagramBpmnLibrary, createDiagramBpmnModule, createDiagramStore, createDiagramSymbolRegistry } from '@openng/optimus-ui/diagram';
import type { DiagramBpmnXmlImportState, DiagramModel, DiagramSession, DiagramStore } from '@openng/optimus-ui/types/diagram';
import { DiagramDemoControlRow } from '@/doc/diagram/shared/diagram-demo-control-row';
import { Accordion, AccordionPanel, AccordionHeader, AccordionContent } from '@openng/optimus-ui/accordion';
import { ButtonDirective } from '@openng/optimus-ui/button';
import { Textarea } from '@openng/optimus-ui/textarea';
import { ToggleSwitch } from '@openng/optimus-ui/toggleswitch';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

const xml = `<?xml version="1.0" encoding="UTF-8"?>
<m:definitions xmlns:m="http://www.omg.org/spec/BPMN/20100524/MODEL" xmlns:bd="http://www.omg.org/spec/BPMN/20100524/DI" xmlns:dc="http://www.omg.org/spec/DD/20100524/DC" id="Definitions" targetNamespace="urn:example:review">
  <m:process id="Process" name="Review" isExecutable="false">
    <m:userTask id="Review" name="Review order"/>
  </m:process>
  <bd:BPMNDiagram id="Diagram"><bd:BPMNPlane id="Plane" bpmnElement="Process">
    <bd:BPMNShape id="ReviewShape" bpmnElement="Review"><dc:Bounds x="40" y="40" width="160" height="80"/></bd:BPMNShape>
  </bd:BPMNPlane></bd:BPMNDiagram>
</m:definitions>`;

@Component({
    selector: 'diagram-bpmn-xml-preview-accept-or-reject-an-import-doc',
    imports: [AppCode, AppDocSectionText, DiagramIdentity, DiagramDemoControlRow, Accordion, AccordionPanel, AccordionHeader, AccordionContent, DiagramModule, DiagramCommandButton, Textarea, FormsModule, ButtonDirective, ToggleSwitch],
    standalone: true,
    template: `
        <app-docsectiontext>
            <p>
                Paste XML or choose a local file. Preview creates a separate read-only store for inspection. <b>Accept candidate</b> starts the import command of the active session, and this example requires the separate <b>Approve import</b> or
                <b>Reject import</b> decision.
            </p>
        </app-docsectiontext>
        <div class="card p-0! overflow-hidden">
            <p-diagram-root [navigationOptions]="{ fitMaxZoom: 1.15 }" #live="pDiagramRoot" [store]="store()" [pageId]="page()" [symbols]="registry" [editingOptions]="editing()" [connectionOptions]="{ requireApproval: true }">
                <section class="source" aria-label="BPMN import source">
                    <div class="file px-4 py-3 block">
                        <input #localFile hidden type="file" accept=".bpmn,.xml,application/xml,text/xml" (change)="chooseFile($event, live)" /><button pButton type="button" [outlined]="true" (click)="localFile.click()">Choose a BPMN file</button>
                    </div>
                    <section class="demo-inspector p-4 min-w-0" aria-label="XML input">
                        <h3 class="demo-section-title mx-0 mt-0 mb-2 text-sm font-semibold leading-normal">XML input</h3>
                        <textarea style="min-height: 140px" class="block w-full" pTextarea aria-label="BPMN XML input" spellcheck="false" [value]="text()" (input)="setText($event)"></textarea>
                    </section>
                    <div class="controls p-4 flex flex-wrap gap-3 items-end min-w-0" role="group" aria-label="Prepare XML candidate">
                        <button pButton type="button" (click)="preview(live)" [disabled]="state().status === 'loading'">Preview XML</button>
                        <button pButton severity="secondary" type="button" [text]="true" (click)="controller?.cancel()">Cancel candidate</button>
                        <button pButton severity="secondary" type="button" [outlined]="true" (click)="restart()">Restart example</button>
                    </div>
                </section>
                <diagram-demo-control-row class="controls p-4 flex flex-wrap gap-3 items-end min-w-0" role="group" aria-label="Candidate acceptance">
                    <button pButton type="button" (click)="controller?.accept()" [disabled]="!acceptAvailable()">Accept candidate</button>
                    <label class="grid flex-col gap-1 max-w-full min-w-0 text-sm leading-normal max-[600px]:[flex:1_1_11rem]" for="xml-readonly" id="xmlpreviewimport-control-1-label"
                        >Read only<p-toggleswitch inputId="xml-readonly" [ngModel]="readOnly()" (ngModelChange)="readOnly.set($event)"
                    /></label>
                </diagram-demo-control-row>
                <div style="min-height: 70px" class="controls decision px-4 pt-0 pb-4 flex flex-wrap gap-3 items-end min-w-0" role="group" aria-label="Host approval" [class.pending]="state().status === 'pending-approval'">
                    @if (state().status === 'pending-approval') {
                        <button pButton type="button" (click)="decide(true)">Approve import</button>
                        <button pButton severity="secondary" type="button" [outlined]="true" (click)="decide(false)">Reject import</button>
                    } @else {
                        <span>No approval pending.</span>
                    }
                </div>
                <div class="controls px-4 pt-0 pb-4 flex flex-wrap gap-3 items-end min-w-0" role="group" aria-label="Current model history and view">
                    <button pButton severity="secondary" type="button" [text]="true" pDiagramCommand="undo">Undo</button>
                    <button pButton severity="secondary" type="button" [text]="true" pDiagramCommand="redo">Redo</button>
                    <button pButton severity="secondary" type="button" [text]="true" pDiagramCommand="fit">Fit current model</button>
                </div>

                <p-diagram-viewport
                    style="background: var(--p-diagram-editor-canvas); color: var(--p-diagram-text)"
                    class="min-w-0 min-h-[560px]! text-sm leading-[1.4] max-[600px]:min-h-[420px]!"
                    label="Current model before XML acceptance"
                    [autoFit]="true"
                />
                <p class="feedback px-4 py-3 m-0 overflow-auto wrap-anywhere max-h-24 text-sm leading-normal" role="status">
                    {{ state().status }} · revision {{ revision() }} · {{ status() }} {{ state().status === 'error' ? state().diagnostics[0]?.message : '' }}
                </p>
            </p-diagram-root>
            @if (previewStore(); as detached) {
                <p class="lesson px-4 pt-3 pb-4 m-0 wrap-anywhere">Detached candidate. Approval replaces the entire current model.</p>
                <p-diagram-root [navigationOptions]="{ fitMaxZoom: 1.15 }" [store]="detached" [pageId]="previewPage()" [symbols]="registry" [editingOptions]="{ readOnly: true }"
                    ><p-diagram-viewport style="background: var(--p-diagram-editor-canvas); color: var(--p-diagram-text)" class="min-w-0 min-h-[560px]! text-sm leading-[1.4] max-[600px]:min-h-[420px]!" label="Detached XML candidate" [autoFit]="true"
                /></p-diagram-root>
            }
            @if (state().diagnostics.length) {
                <p-accordion class="demo-disclosure mx-4 mt-3 mb-4 block min-w-0 [--p-accordion-panel-border-width:0]"
                    ><p-accordion-panel value="1"
                        ><p-accordion-header>Import diagnostics</p-accordion-header
                        ><p-accordion-content
                            ><div class="demo-panel-body max-h-96 overflow-auto wrap-anywhere">
                                <ul>
                                    @for (itemRow of state().diagnostics | diagramIdentity; track itemRow.key) {
                                        @let item = itemRow.value;
                                        <li>{{ item.representation }} · {{ item.code }} · {{ item.path }} · {{ item.message }}</li>
                                    }
                                </ul>
                            </div></p-accordion-content
                        ></p-accordion-panel
                    ></p-accordion
                >
            }
        </div>
        <app-code></app-code>
        <app-docsectiontext>
            <p>Approval commits one model replacement. Undo restores the previous model, and Redo uses the current editing policy. Cancel removes the candidate without committing it. A read-only policy permits inspection but prevents acceptance.</p>
        </app-docsectiontext>
        <app-docsectiontext>
            <p>
                The application constructs <i>DiagramBpmnXmlImportController(store, session)</i> only after the session of the root is available, subscribes to its state, and disposes it when that session changes or the component is destroyed.
                <i>preview(text, options)</i> reads immediately. <i>load(loader, options)</i> supplies a cancellable, latest-wins transport and prepares the detached candidate in resumable steps. The <i>loading</i> state covers both reading and
                preparation, and input and cancellation can run between steps. <i>accept()</i>, <i>resolve(requestId, accepted)</i>, <i>cancel()</i> and <i>dispose()</i> retain the authority of the session. <i>DiagramBpmnXmlImport</i> is the
                projected-control alternative, with <i>setText</i>, <i>chooseFile</i>, <i>preview</i>, <i>accept</i>, <i>resolve</i>, <i>cancel</i>, <i>state</i>, <i>text</i> and <i>fileError</i>.
            </p>
        </app-docsectiontext>
        <app-docsectiontext>
            <div class="doc-tablewrapper">
                <table class="doc-table">
                    <thead>
                        <tr>
                            <th>State</th>
                            <th>Application responsibility</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr>
                            <td><i>loading</i> / <i>preview</i></td>
                            <td>Show the reading and preparation progress, or the detached candidate and its diagnostics.</td>
                        </tr>
                        <tr>
                            <td><i>pending-approval</i></td>
                            <td>Resolve the exact <i>requestId</i> through the controller; the acceptance has not committed.</td>
                        </tr>
                        <tr>
                            <td><i>pending-store</i></td>
                            <td>A controlled store needs its normal host acknowledgement. The import approval alone is insufficient.</td>
                        </tr>
                        <tr>
                            <td><i>committed</i></td>
                            <td>Read the current store and keep the <i>pageId</i> of the root valid. Accept imports all candidate pages, regardless of the preview page being viewed.</td>
                        </tr>
                        <tr>
                            <td><i>error</i> / <i>cancelled</i> / <i>stale</i> / <i>disposed</i></td>
                            <td>Keep the existing model. Prepare a new candidate when appropriate.</td>
                        </tr>
                    </tbody>
                </table>
            </div>
        </app-docsectiontext>
        <app-docsectiontext>
            <p>
                <i>readDiagramBpmnXml</i> and <i>preview</i> remain synchronous. Use <i>load(async () =&gt; text, options)</i> when pasted or already loaded text needs interruptible preparation. It uses the same parser, mapping, validation, resource
                limits and immutable result as the synchronous reader. The scheduling adds elapsed time; it does not promise a fixed frame duration or move the work into a Worker. No partial candidate is published.
            </p>
        </app-docsectiontext>
        <app-docsectiontext>
            <p>
                A model revision, another editing preview or proposal, an editing-policy change, a cancellation or a disposal invalidates the preparation. Acceptance rechecks the ownership and the current permissions, including locks and notation
                validation, and a whole-model replacement conservatively requires editing permission for the affected owners. Do not set the store directly to bypass these checks. A successful reader result alone does not authorize an acceptance.
            </p>
        </app-docsectiontext>
        <app-docsectiontext>
            <p>
                The example owns its file input, the byte check, the <i>FileReader</i>, the decoding of UTF-8 and of UTF-16 marked by a BOM, and the error feedback. Changing the text cancels the old candidate. The loader observes the cancellation and
                releases its callbacks, so an old read cannot replace new text. Test the native file selection and the decoding with the file types and browsers that your application supports.
            </p>
        </app-docsectiontext>
    `,
    styles: [
        `
            p-accordion.demo-disclosure:has(+ p-accordion.demo-disclosure),
            p-accordion.demo-disclosure > p-accordion-panel:has(+ p-accordion-panel) {
                --p-accordion-panel-border-width: 0 0 1px 0;
            }
        `
    ],
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class BpmnXmlPreviewAcceptOrRejectAnImportDoc {
    readonly store = signal(this.create());
    readonly registry = createDiagramSymbolRegistry();
    readonly page = signal('original');
    readonly previewPage = signal('');
    readonly text = signal(xml);
    readonly readOnly = signal(false);
    readonly editing = computed(() => ({ readOnly: this.readOnly() }));
    readonly state = signal<DiagramBpmnXmlImportState>({ status: 'idle', diagnostics: [] });
    readonly previewStore = signal<DiagramStore | null>(null);
    readonly revision = signal(0);
    readonly status = signal('Preview, accept the candidate, then approve or reject.');
    controller?: DiagramBpmnXmlImportController;
    readonly root = viewChild(DiagramRoot);
    readonly acceptAvailable = computed(() => {
        const root = this.root(),
            candidate = this.state().candidate;

        if (!root || this.readOnly() || this.state().status !== 'preview' || !candidate) return false;

        root.interaction();
        this.revision();
        this.store();
        const model: DiagramModel = JSON.parse(JSON.stringify(candidate.model));

        return root.session().connections.availability({ kind: 'notation', moduleId: 'bpmn', commands: [{ kind: 'replace-model', model }] }).available;
    });
    private session?: DiagramSession;
    private unsubscribe = () => {};
    private candidate?: unknown;
    private readonly retired = new Map<ReturnType<typeof setTimeout>, DiagramStore>();
    private create() {
        const made = createDiagramStore(
            { schemaVersion: 1, id: 'xml-import-document', pages: [{ id: 'original', name: 'Current model' }], layers: [{ id: 'layer', pageId: 'original', name: 'Main' }], nodes: [], connectors: [] },
            { notationModules: [createDiagramBpmnModule()] }
        );

        if (made.ok === false) throw Error('Invalid example model.');

        return made.value;
    }
    constructor() {
        for (const symbol of createDiagramBpmnLibrary().symbols) this.registry.register(symbol);
        effect((onCleanup) => {
            const store = this.store();

            const update = () => {
                this.page.set(store.getSnapshot().pages[0].id);
                this.revision.set(store.revision);
            };

            update();
            onCleanup(store.subscribeCommits(update));
        });
        inject(DestroyRef).onDestroy(() => {
            this.unsubscribe();
            this.controller?.dispose();
            this.previewStore()?.dispose();

            for (const [timer, old] of this.retired) {
                clearTimeout(timer);
                old.dispose();
            }

            this.registry.dispose();
            this.store().dispose();
        });
    }
    private importer(root: DiagramRoot) {
        const session = root.session();

        if (this.session !== session) {
            this.unsubscribe();
            this.controller?.dispose();
            this.session = session;
            this.controller = new DiagramBpmnXmlImportController(this.store(), session);
            this.unsubscribe = this.controller.subscribe((state) => this.changed(state));
        }

        return this.controller!;
    }
    restart() {
        this.unsubscribe();

        this.unsubscribe = () => {};

        this.controller?.dispose();
        this.controller = undefined;
        this.session = undefined;
        this.changed({ status: 'idle', diagnostics: [] });
        this.text.set(xml);
        this.readOnly.set(false);
        this.previewPage.set('');
        const old = this.store();

        this.store.set(this.create());
        this.retire(old);
        this.page.set('original');
        this.revision.set(0);
        this.status.set('Example restarted. Preview the XML to begin.');
    }
    private retire(old: DiagramStore) {
        const timer = setTimeout(() => {
            old.dispose();
            this.retired.delete(timer);
        }, 0);

        this.retired.set(timer, old);
    }
    preview(root: DiagramRoot) {
        this.importer(root).preview(this.text());
    }
    setText(event: Event) {
        this.controller?.cancel();
        this.text.set((event.target as HTMLTextAreaElement).value);
    }
    decide(accepted: boolean) {
        const id = this.state().requestId;

        if (id) this.controller?.resolve(id, accepted);
    }
    chooseFile(event: Event, root: DiagramRoot) {
        const input = event.target as HTMLInputElement,
            file = input.files?.[0];

        input.value = '';
        if (!file) return;

        const importer = this.importer(root);

        importer.cancel();

        if (file.size > 8388608) {
            this.status.set('File exceeds the 8 MiB input ceiling.');

            return;
        }

        void importer.load(
            (signal) =>
                new Promise<string>((resolve, reject) => {
                    const reader = new FileReader();

                    const cleanup = () => {
                        signal.removeEventListener('abort', abort);
                        reader.onload = null;
                        reader.onerror = null;
                        reader.onabort = null;
                    };

                    const abort = () => {
                        reader.abort();
                        cleanup();
                        reject(Error('File read cancelled.'));
                    };

                    reader.onload = () => {
                        const buffer = reader.result;

                        cleanup();

                        if (!(buffer instanceof ArrayBuffer)) {
                            reject(Error('Expected file bytes.'));

                            return;
                        }

                        try {
                            const bytes = new Uint8Array(buffer);
                            const encoding = bytes[0] === 255 && bytes[1] === 254 ? 'utf-16le' : bytes[0] === 254 && bytes[1] === 255 ? 'utf-16be' : 'utf-8';
                            const text = new TextDecoder(encoding, { fatal: true }).decode(bytes);

                            if (signal.aborted) {
                                reject(Error('File read cancelled.'));

                                return;
                            }

                            this.text.set(text);
                            resolve(text);
                        } catch (error) {
                            reject(error);
                        }
                    };

                    reader.onerror = () => {
                        cleanup();
                        reject(Error('File read failed.'));
                    };

                    reader.onabort = () => {
                        cleanup();
                        reject(Error('File read cancelled.'));
                    };

                    signal.addEventListener('abort', abort);

                    if (signal.aborted) {
                        abort();

                        return;
                    }

                    reader.readAsArrayBuffer(file);
                })
        );
    }
    private changed(state: DiagramBpmnXmlImportState) {
        this.state.set(state);
        const candidate = ['preview', 'pending-approval', 'pending-store'].includes(state.status) ? state.candidate?.model : undefined;

        if (candidate === this.candidate) return;

        this.candidate = candidate;
        const old = this.previewStore();

        this.previewStore.set(null);

        if (old) this.retire(old);

        if (candidate) {
            const made = createDiagramStore(candidate, { notationModules: [createDiagramBpmnModule()] });

            if (made.ok) {
                this.previewPage.set(made.value.getSnapshot().pages[0].id);
                this.previewStore.set(made.value);
            }
        }
    }
}
