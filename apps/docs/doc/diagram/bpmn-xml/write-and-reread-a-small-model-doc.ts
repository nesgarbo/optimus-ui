import { ChangeDetectionStrategy, Component, DestroyRef, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { DiagramBpmnXmlExport, DiagramIdentity, DiagramModule, createDiagramBpmnLibrary, createDiagramBpmnModule, createDiagramStore, createDiagramSymbolRegistry, readDiagramBpmnXml } from '@openng/optimus-ui/diagram';
import type { DiagramBpmnXmlDiagnostic, DiagramBpmnXmlOptions, DiagramBpmnXmlResult } from '@openng/optimus-ui/types/diagram';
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
    selector: 'diagram-bpmn-xml-write-and-reread-a-small-model-doc',
    imports: [AppCode, AppDocSectionText, DiagramIdentity, DiagramDemoControlRow, Accordion, AccordionPanel, AccordionHeader, AccordionContent, DiagramModule, DiagramBpmnXmlExport, Textarea, FormsModule, ButtonDirective, ToggleSwitch],
    standalone: true,
    template: `
        <app-docsectiontext>
            <p>Write the single task, then inspect the generated XML, the writer identity map and the reader notes. Turn the owned metadata off to see the presentation-loss report.</p>
        </app-docsectiontext>
        <div class="card p-0! overflow-hidden">
            <p-diagram-bpmn-xml-export #writer="diagramBpmnXmlExport" [value]="snapshot()" [options]="options()" filename="review.bpmn" (exported)="result.set($event)" (downloaded)="status.set('Browser download requested: ' + $event.filename)">
                <diagram-demo-control-row class="controls p-4 flex flex-wrap gap-3 items-end min-w-0" role="group" aria-label="XML round trip">
                    <button pButton type="button" (click)="roundTrip(writer)">Write and read XML</button>
                    <button pButton severity="secondary" type="button" [outlined]="true" (click)="writer.download()">Download BPMN</button>
                    <label class="grid flex-col gap-1 max-w-full min-w-0 text-sm leading-normal max-[600px]:[flex:1_1_11rem]" for="xml-owned" id="xmlroundtrip-control-1-label"
                        >Owned metadata<p-toggleswitch inputId="xml-owned" [ngModel]="extensions()" (ngModelChange)="extensions.set($event)"
                    /></label>
                </diagram-demo-control-row>

                <p-diagram-root [navigationOptions]="{ fitMaxZoom: 1.15 }" [store]="store" pageId="Process" [symbols]="registry" [editingOptions]="{ readOnly: true }">
                    <p-diagram-viewport
                        style="background: var(--p-diagram-editor-canvas); color: var(--p-diagram-text)"
                        class="min-w-0 min-h-[560px]! text-sm leading-[1.4] max-[600px]:min-h-[420px]!"
                        label="Task for XML round trip"
                        [autoFit]="true"
                    />
                </p-diagram-root>
                <p class="feedback px-4 py-3 m-0 overflow-auto wrap-anywhere max-h-24 text-sm leading-normal" role="status" aria-live="polite">{{ status() }} {{ writer.downloadError() }}</p>
                @if (result()) {
                    <p-accordion class="demo-disclosure mx-4 mt-3 mb-4 block min-w-0 [--p-accordion-panel-border-width:0]"
                        ><p-accordion-panel value="1"
                            ><p-accordion-header>Writer diagnostics and identity map</p-accordion-header
                            ><p-accordion-content
                                ><div class="demo-panel-body max-h-96 overflow-auto wrap-anywhere">
                                    <ul>
                                        @for (itemRow of result()?.diagnostics ?? [] | diagramIdentity; track itemRow.key) {
                                            @let item = itemRow.value;
                                            <li>{{ item.representation }} · {{ item.code }} · {{ item.message }}</li>
                                        }
                                    </ul>
                                    @if (result(); as written) {
                                        @if (written.ok) {
                                            <ul>
                                                @for (identityRow of written.identities | diagramIdentity; track identityRow.key) {
                                                    @let identity = identityRow.value;
                                                    <li>{{ identity.domain }} · {{ identity.nativeId }} → {{ identity.xmlId }}</li>
                                                }
                                            </ul>
                                        }
                                    }
                                </div></p-accordion-content
                            ></p-accordion-panel
                        ></p-accordion
                    >
                }
                @if (readerDiagnostics().length) {
                    <p-accordion class="demo-disclosure mx-4 mt-3 mb-4 block min-w-0 [--p-accordion-panel-border-width:0]"
                        ><p-accordion-panel value="2"
                            ><p-accordion-header>Reader diagnostics</p-accordion-header
                            ><p-accordion-content
                                ><div class="demo-panel-body max-h-96 overflow-auto wrap-anywhere">
                                    <ul>
                                        @for (itemRow of readerDiagnostics() | diagramIdentity; track itemRow.key) {
                                            @let item = itemRow.value;
                                            <li>{{ item.representation }} · {{ item.path }} · {{ item.message }}</li>
                                        }
                                    </ul>
                                </div></p-accordion-content
                            ></p-accordion-panel
                        ></p-accordion
                    >
                }
                @if (output()) {
                    <p-accordion class="demo-disclosure mx-4 mt-3 mb-4 block min-w-0 [--p-accordion-panel-border-width:0]"
                        ><p-accordion-panel value="3"
                            ><p-accordion-header>Generated XML</p-accordion-header
                            ><p-accordion-content
                                ><div class="demo-panel-body max-h-96 overflow-auto wrap-anywhere">
                                    <textarea style="min-height: 140px" class="block w-full" pTextarea aria-label="Generated BPMN XML" readonly [value]="output()"></textarea></div></p-accordion-content></p-accordion-panel
                    ></p-accordion>
                }
            </p-diagram-bpmn-xml-export>
        </div>
        <app-code></app-code>
        <app-docsectiontext>
            <p>
                Reading the output produces a detached immutable model; it does not change the displayed store. A supported round trip preserves the standard graph and the DI within this profile. It is not a byte-identical XML round trip, and it does
                not promise to preserve the extensions of other tools.
            </p>
        </app-docsectiontext>
        <app-docsectiontext>
            <p>
                <i>writeDiagramBpmnXml(model, options)</i> returns <i>&#123; ok: true, xml, bytes, identities, diagnostics &#125;</i> or <i>&#123; ok: false, diagnostics &#125;</i>. <i>readDiagramBpmnXml(text, options)</i> returns a detached
                <i>model</i> with <i>identities</i> and <i>diagnostics</i> on success, and no partial model on failure. <i>DiagramBpmnXmlExport</i> adds <i>export()</i> and the browser <i>download()</i>, with the <i>result</i> and
                <i>downloadError</i> signals. Its <i>downloaded</i> output reports a download request, and the browser owns the final save.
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
export class BpmnXmlWriteAndRereadASmallModelDoc {
    readonly store = this.create();
    readonly snapshot = signal(this.store.getSnapshot());
    readonly registry = createDiagramSymbolRegistry();
    readonly extensions = signal(true);
    readonly options = computed<DiagramBpmnXmlOptions>(() => ({ targetNamespace: 'urn:example:review', extensions: this.extensions(), curves: 'flatten', curveError: 0.25, descriptors: 'preserve' }));
    readonly result = signal<DiagramBpmnXmlResult | null>(null);
    readonly output = signal('');
    readonly readerDiagnostics = signal<readonly DiagramBpmnXmlDiagnostic[]>([]);
    readonly status = signal('Write the task, reread it, and inspect both sets of diagnostics.');
    private create() {
        const read = readDiagramBpmnXml(xml);

        if (read.ok === false) throw Error('Invalid example XML.');

        const made = createDiagramStore(read.model, { notationModules: [createDiagramBpmnModule()] });

        if (made.ok === false) throw Error('Invalid example model.');

        return made.value;
    }
    constructor() {
        for (const symbol of createDiagramBpmnLibrary().symbols) this.registry.register(symbol);
        inject(DestroyRef).onDestroy(() => {
            this.registry.dispose();
            this.store.dispose();
        });
    }
    roundTrip(writer: DiagramBpmnXmlExport) {
        this.readerDiagnostics.set([]);
        const written = writer.export();

        this.output.set(written.ok ? written.xml : '');

        if (written.ok === false) {
            this.status.set('Writer rejected the model. Review diagnostics.');

            return;
        }

        const read = readDiagramBpmnXml(written.xml);

        this.readerDiagnostics.set(read.diagnostics);
        this.status.set(read.ok ? `Reread ${read.model.nodes.length} task; writer ${written.diagnostics.length} notes, reader ${read.diagnostics.length} notes. Review both reports below.` : 'Reread rejected. Review the reader diagnostics.');
    }
}
