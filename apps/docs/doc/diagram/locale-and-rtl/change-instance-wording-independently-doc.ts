import { ChangeDetectionStrategy, Component, DestroyRef, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { DiagramDemoControlRow } from '@/doc/diagram/shared/diagram-demo-control-row';
import { ButtonDirective } from '@openng/optimus-ui/button';
import { Select } from '@openng/optimus-ui/select';
import { DiagramCanvasUI, DiagramCommandButton, DiagramEditorUI, DiagramExplorerUI, DiagramModule, type DiagramRoot, DiagramSidebarUI, type DiagramTextOverrides, type DiagramUIMessages, createDiagramStore } from '@openng/optimus-ui/diagram';
import type { DiagramModel } from '@openng/optimus-ui/types/diagram';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

function createStore() {
    const model: DiagramModel = {
        schemaVersion: 1,
        id: 'locale-direction-demo-document',
        pages: [{ id: 'page', name: 'Request review' }],
        layers: [{ id: 'layer', pageId: 'page', name: 'Workflow' }],
        nodes: [
            { id: 'request', type: 'task', pageId: 'page', layerId: 'layer', bounds: { x: 45, y: 90, width: 170, height: 96 }, rotation: 0, ports: [], labels: [], data: { title: 'Review request', detail: 'Confirm scope' } },
            { id: 'decision', type: 'task', pageId: 'page', layerId: 'layer', bounds: { x: 340, y: 90, width: 170, height: 96 }, rotation: 0, ports: [], labels: [], data: { title: 'Approve request', detail: 'Share the outcome' } }
        ],
        connectors: [
            { id: 'review-flow', type: 'polyline', pageId: 'page', layerId: 'layer', source: { kind: 'node', nodeId: 'request' }, target: { kind: 'node', nodeId: 'decision' }, waypoints: [], labels: [], targetDecorator: { kind: 'arrow', size: 10 } }
        ]
    };
    const result = createDiagramStore(model);

    if (result.ok === false) throw new Error('Invalid locale-direction-demo-document fixture: ' + JSON.stringify(result.diagnostics));

    return result.value;
}

@Component({
    selector: 'diagram-locale-and-rtl-change-instance-wording-independently-doc',
    imports: [AppCode, AppDocSectionText, DiagramDemoControlRow, DiagramModule, DiagramCommandButton, ButtonDirective, FormsModule, Select, DiagramEditorUI, DiagramSidebarUI, DiagramCanvasUI, DiagramExplorerUI],
    standalone: true,
    template: `
        <app-docsectiontext>
            <p>
                Choose Turkish generated phrases, select or reveal an Explorer result and compare its feedback. The Explorer copy comes from its <i>messages</i> input and the application owns the sidebar title and the caption. Change direction
                separately.
            </p>
        </app-docsectiontext>
        <div class="card p-0! overflow-hidden">
            @for (current of [store()]; track current) {
                <p-diagram-root [navigationOptions]="{ fitMaxZoom: 1.15 }" #root="pDiagramRoot" [store]="current" pageId="page" (commit)="revision.set($event.revision); feedback.set('')" [text]="text()">
                    <div class="controls p-4 flex flex-wrap items-end gap-3 min-w-0" role="group" aria-label="Instance wording and RTL controls">
                        <diagram-demo-control-row class="primary-controls flex flex-wrap items-end gap-2 min-w-0 max-[600px]:w-full" role="group" aria-label="Instance wording and RTL choices">
                            <label class="field grid gap-1 min-w-0 max-w-full text-sm leading-normal" for="localedirection-control-1"
                                ><span id="localedirection-control-1-label">Generated wording</span
                                ><p-select
                                    ariaLabelledBy="localedirection-control-1-label"
                                    inputId="localedirection-control-1"
                                    class="w-44 max-w-full"
                                    ariaLabel="Generated Diagram wording"
                                    [options]="languages"
                                    optionLabel="label"
                                    optionValue="value"
                                    [ngModel]="language()"
                                    (ngModelChange)="language.set($event)"
                                    appendTo="body" /></label
                            ><label class="field grid gap-1 min-w-0 max-w-full text-sm leading-normal" for="localedirection-control-2"
                                ><span id="localedirection-control-2-label">Interface direction</span
                                ><p-select
                                    ariaLabelledBy="localedirection-control-2-label"
                                    inputId="localedirection-control-2"
                                    class="w-44 max-w-full"
                                    ariaLabel="Interface direction"
                                    [options]="directions"
                                    optionLabel="label"
                                    optionValue="value"
                                    [ngModel]="direction()"
                                    (ngModelChange)="direction.set($event)"
                                    appendTo="body"
                            /></label>
                        </diagram-demo-control-row>
                        <div class="secondary-controls flex flex-wrap items-end gap-2 min-w-0 max-[600px]:w-full" role="group" aria-label="History, view and reset">
                            <button pButton severity="secondary" class="demo-action" type="button" [outlined]="true" pDiagramCommand="undo">Undo</button
                            ><button pButton severity="secondary" class="demo-action" type="button" [outlined]="true" pDiagramCommand="fit">Fit</button
                            ><button pButton severity="secondary" class="demo-action" type="button" [outlined]="true" (click)="reset()">Reset</button>
                        </div>
                    </div>
                    <ng-container *pDiagramNodeDef="'task'; let node = node">
                        @if (!node.labels.length) {
                            <strong class="node-title p-2 block text-center text-sm font-semibold leading-[1.35] wrap-anywhere max-w-full">{{ node.data?.['title'] }}</strong>
                        }
                    </ng-container>
                    <p class="guidance px-4 pt-0 pb-4 m-0 wrap-anywhere">
                        Choose generated Diagram wording and interface direction independently. The Explorer uses root phrases for result context and feedback, and its own <i>messages</i> for the Search, Select and Reveal copy. RTL moves interface
                        regions, while the request still connects left to right in world space.
                    </p>
                    <p-diagram-editor-ui style="--diagram-editor-height: auto; --diagram-editor-canvas-height: auto" class="demo-editor min-h-0! border-0! rounded-none!" [dir]="direction()">
                        <p-diagram-sidebar-ui diagramEditorStart [title]="turkish() ? 'Grafik gezgini' : 'Graph explorer'"><p-diagram-explorer-ui [canvas]="viewport" [messages]="uiText()" /></p-diagram-sidebar-ui>
                        <p-diagram-canvas-ui [hint]="turkish() ? 'Uygulamanın başlığı' : 'Application-owned caption'"
                            ><p-diagram-viewport class="w-full min-h-[560px]! text-sm leading-[1.4] max-[600px]:min-h-[420px]!" #viewport="pDiagramViewport" label="Instance wording and direction canvas" [autoFit]="true" [style.height.px]="360"
                        /></p-diagram-canvas-ui>
                    </p-diagram-editor-ui>
                    <p class="feedback px-4 py-3 m-0 wrap-anywhere max-h-24 overflow-auto text-sm leading-normal" role="status" aria-live="polite">{{ summary(root) }}</p>
                </p-diagram-root>
            }
        </div>
        <app-code></app-code>
        <app-docsectiontext>
            <p>
                Bind a stable <i>DiagramTextOverrides</i> object to root <i>text</i>. It is a partial <i>DiagramText</i>: omitted keys keep the English defaults. String and callback fields must retain their actual signatures. Two roots resolve their
                own phrases; there is no required global locale registration.
            </p>
        </app-docsectiontext>
        <app-code [code]="code1" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <div class="doc-tablewrapper">
                <table class="doc-table">
                    <thead>
                        <tr>
                            <th>Generated phrase group</th>
                            <th>Keys</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr>
                            <td>Canvas instructions and live state</td>
                            <td><i>viewportInstructions</i>, <i>viewportAnnouncement</i></td>
                        </tr>
                        <tr>
                            <td>Accessible node/edge/port naming</td>
                            <td><i>node</i>, <i>connector</i>, <i>connectorFallback</i>, <i>port</i>, <i>connectPort</i>, <i>freePoint</i></td>
                        </tr>
                        <tr>
                            <td>Search context and relations</td>
                            <td><i>hiddenLayer</i>, <i>collapsedAncestor</i>, <i>unavailableInView</i>, <i>incoming</i>, <i>outgoing</i>, <i>noConnections</i></td>
                        </tr>
                        <tr>
                            <td>Explorer actions and changed records</td>
                            <td><i>cannotSelect</i>, <i>cannotReveal</i>, <i>selected</i>, <i>revealed</i>, <i>itemChanged</i></td>
                        </tr>
                    </tbody>
                </table>
            </div>
            <p>Override complete viewport instructions only when the translated text still matches actual keys. Callback diagnostic messages are generated by their own validation contract; replacing a phrase does not translate every diagnostic.</p>
        </app-docsectiontext>
    `,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class LocaleAndRtlChangeInstanceWordingIndependentlyDoc {
    code1 = {
        typescript: `import { type DiagramTextOverrides } from '@openng/optimus-ui/diagram';

const text: DiagramTextOverrides = {
    noConnections: 'Bağlantı yok',
    selected: (name) => \`\${name} seçildi.\`,
    revealed: (name) => \`\${name} görünür alana getirildi.\`
};`
    };

    readonly store = signal(createStore());
    readonly revision = signal(0);
    readonly feedback = signal('');
    snapshot() {
        this.revision();

        return this.store().getSnapshot();
    }
    summary(root: DiagramRoot): string {
        const state = root.interaction();

        return state.selectedIds.length + ' selected · ' + (this.feedback() || 'Changes use the shared model and history.');
    }
    readonly language = signal('english');
    readonly direction = signal<'ltr' | 'rtl'>('ltr');
    readonly languages = [
        { label: 'English defaults', value: 'english' },
        { label: 'Turkish generated phrases', value: 'turkish' }
    ];
    readonly directions = [
        { label: 'Left to right', value: 'ltr' },
        { label: 'Right to left', value: 'rtl' }
    ];
    readonly turkish = computed(() => this.language() === 'turkish');
    readonly uiText = computed<Partial<DiagramUIMessages>>(() =>
        this.turkish() ? { searchPage: 'Bu sayfada ara', select: 'Seç', explorerResults: 'Arama sonuçları', selectResult: '{name} öğesini seç', reveal: 'Göster ve odakla', revealResult: '{name} öğesini göster ve odakla' } : {}
    );
    readonly text = computed<DiagramTextOverrides>(() =>
        this.language() === 'turkish'
            ? {
                  node: (name, selected) => name + (selected ? ', seçili' : ''),
                  noConnections: 'Bağlantı yok',
                  selected: (name) => name + ' seçildi.',
                  revealed: (name) => name + ' görünür alana getirildi.',
                  incoming: (count, names) => count + ' gelen: ' + names.join(', '),
                  outgoing: (count, names) => count + ' giden: ' + names.join(', ')
              }
            : {}
    );
    constructor() {
        inject(DestroyRef).onDestroy(() => {
            this.store().dispose();
        });
    }
    reset(): void {
        const previous = this.store();

        this.store.set(createStore());
        previous.dispose();
        this.revision.set(0);
        this.feedback.set('');
        this.language.set('english');
        this.direction.set('ltr');
    }
}
