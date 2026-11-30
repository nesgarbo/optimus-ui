import { ChangeDetectionStrategy, Component, DestroyRef, inject, signal } from '@angular/core';
import { ButtonDirective } from '@openng/optimus-ui/button';
import { DiagramCommandButton, DiagramModule, type DiagramRoot, createDiagramStore, createDiagramSymbolNode, createDiagramSymbolRegistry } from '@openng/optimus-ui/diagram';
import type { DiagramJsonValue, DiagramSymbolDefinition } from '@openng/optimus-ui/types/diagram';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

const ticket = {
    id: 'example.ticket',
    name: 'Ticket',
    description: 'An original reusable ticket with a notched outline and two ports.',
    category: 'Application',
    width: 120,
    height: 80,
    boundary: 'rectangle',
    ports: [
        { key: 'in', position: { x: 0, y: 40 }, direction: 'input' },
        { key: 'out', position: { x: 120, y: 40 }, direction: 'output' }
    ],
    graphics: [
        { key: 'body', kind: 'path', d: 'M 1 1 L 119 1 L 119 28 Q 106 40 119 52 L 119 79 L 1 79 L 1 52 Q 14 40 1 28 Z', fill: 'nodeFill', stroke: 'currentColor', strokeWidth: 2 },
        { key: 'title', kind: 'text', x: 60, y: 37, text: 'Ticket', fontSize: 16, anchor: 'middle', fill: 'currentColor', stroke: 'none' },
        { key: 'seal', kind: 'ellipse', cx: 88, cy: 18, rx: 7, ry: 5, fill: 'none', stroke: 'currentColor', opacity: 0.6, transform: { a: 1, b: 0, c: 0.15, d: 1, e: 0, f: 0 } },
        { key: 'tear', kind: 'path', d: 'M 24 55 L 96 55', fill: 'none', stroke: 'currentColor', strokeDash: [4, 4], opacity: 0.7 }
    ]
} satisfies DiagramSymbolDefinition;

function createStore() {
    const registered = createDiagramSymbolNode(ticket, { id: 'registered', pageId: 'page', layerId: 'layer', bounds: { x: 0, y: 0, width: 180, height: 120 }, data: { title: 'Registered ticket' } });
    const embedded = createDiagramSymbolNode(ticket, { id: 'embedded', pageId: 'page', layerId: 'layer', bounds: { x: 260, y: 0, width: 180, height: 120 }, data: { title: 'Ticket with embedded fallback' } });

    embedded.extensions = { ...embedded.extensions, primeuiEmbeddedSymbol: ticket as unknown as DiagramJsonValue };
    const nodes = [registered, embedded];
    const result = createDiagramStore({ schemaVersion: 1, id: 'reusable-symbol', pages: [{ id: 'page', name: 'Symbols' }], layers: [{ id: 'layer', pageId: 'page', name: 'Artwork' }], nodes, connectors: [] });

    if (result.ok === false) throw new Error('Invalid symbol model.');

    return result.value;
}

@Component({
    selector: 'diagram-symbols-an-original-reusable-symbol-doc',
    imports: [AppCode, AppDocSectionText, DiagramModule, DiagramCommandButton, ButtonDirective],
    standalone: true,
    template: `
        <app-docsectiontext>
            <p>
                The Ticket example defines a notched path, text, a transformed ellipse and a dashed tear line on a 120 × 80 intrinsic viewport. Its conservative picking boundary is a rectangle; the notch is artwork. Input and output ports provide
                explicit attachment points.
            </p>
        </app-docsectiontext>
        <div class="card p-0! overflow-hidden">
            @for (current of [store()]; track current) {
                <p-diagram-root [navigationOptions]="{ fitMaxZoom: 1.15 }" #root="pDiagramRoot" [store]="current" pageId="page" [symbols]="registry">
                    <div class="controls p-4 m-0 flex flex-wrap items-end gap-3 min-w-0" role="group" aria-label="Reusable ticket symbols controls">
                        <div class="editing-controls flex flex-wrap items-end gap-2 min-w-0 max-[600px]:w-full">
                            <button pButton class="demo-action" type="button" [outlined]="!registered()" [attr.aria-pressed]="registered()" (click)="toggleRegistration()">{{ registered() ? 'Remove registration' : 'Restore registration' }}</button
                            ><button pButton class="demo-action" type="button" (click)="updateArtwork()">Update artwork</button
                            ><button pButton severity="secondary" class="demo-action" type="button" [outlined]="true" (click)="transform(root, 'resize')">Grow tickets 10%</button
                            ><button pButton severity="secondary" class="demo-action" type="button" [outlined]="true" (click)="transform(root, 'rotate')">Rotate tickets 15°</button>
                        </div>
                        <div class="secondary-controls flex flex-wrap items-end gap-2 min-w-0 max-[600px]:w-full" role="group" aria-label="History, view and reset">
                            <button pButton severity="secondary" class="demo-action" type="button" [outlined]="true" pDiagramCommand="undo">Undo</button
                            ><button pButton severity="secondary" class="demo-action" type="button" [outlined]="true" pDiagramCommand="fit">Fit</button
                            ><button pButton severity="secondary" class="demo-action" type="button" [outlined]="true" (click)="reset()">Reset</button>
                        </div>
                    </div>
                    <p class="guidance px-4 pt-0 pb-4 m-0 wrap-anywhere">Left: registration-only reference. Right: the same reference with portable embedded artwork. Remove the registration to compare their outcomes.</p>
                    <p-diagram-viewport class="min-h-[560px]! text-sm leading-[1.4] max-[600px]:min-h-[420px]!" label="Reusable ticket symbols" [autoFit]="true" />
                    <p class="feedback px-4 py-3 m-0 wrap-anywhere max-h-24 overflow-auto text-sm leading-normal" role="status" aria-live="polite">{{ feedback() }}</p>
                </p-diagram-root>
            }
        </div>
        <app-code></app-code>
        <app-docsectiontext>
            <p>
                Choose <strong>Grow tickets 10%</strong> or <strong>Rotate tickets 15°</strong>, then <strong>Undo</strong>. The node geometry changes through the editing session. The artwork scales with the node, and its symbol ports scale from
                intrinsic coordinates. Registration changes have a separate lifetime and do not enter Undo history.
            </p>
            <div class="doc-tablewrapper">
                <table class="doc-table">
                    <thead>
                        <tr>
                            <th>Definition field</th>
                            <th>Contract</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr>
                            <td><i>id</i>, <i>name</i>, <i>description</i>, <i>category</i></td>
                            <td>Stable identity and descriptive metadata</td>
                        </tr>
                        <tr>
                            <td><i>width</i>, <i>height</i></td>
                            <td>Intrinsic viewport dimensions from 1 to 4096 each</td>
                        </tr>
                        <tr>
                            <td><i>boundary</i></td>
                            <td>Conservative <i>rectangle</i>, <i>ellipse</i> or <i>diamond</i> picking and docking body</td>
                        </tr>
                        <tr>
                            <td><i>graphics</i></td>
                            <td>Ordered path, rectangle, ellipse, text or image records with unique <i>key</i> values</td>
                        </tr>
                        <tr>
                            <td><i>ports</i></td>
                            <td>Unique <i>key</i>, intrinsic <i>position</i>, and optional <i>input</i>, <i>output</i> or <i>both</i> direction</td>
                        </tr>
                    </tbody>
                </table>
            </div>
            <p>
                The graphic API supports <i>fill</i>, <i>stroke</i>, <i>strokeWidth</i>, <i>strokeDash</i>, <i>opacity</i> and a finite affine <i>transform</i> (<i>a</i>, <i>b</i>, <i>c</i>, <i>d</i>, <i>e</i>, <i>f</i>). Graphics stay clipped to the
                intrinsic viewport. Paths use explicit absolute <i>M</i>, <i>L</i>, <i>H</i>, <i>V</i>, <i>C</i>, <i>Q</i> and <i>Z</i> commands. Use <i>nodeFill</i>, <i>currentColor</i>, <i>none</i>, <i>transparent</i>, or <i>#RGB</i>,
                <i>#RRGGBB</i> and <i>#RRGGBBAA</i> paints; arbitrary CSS paints and external resources are rejected.
            </p>
            <p><strong>Creating a node</strong></p>
            <p>
                <i>createDiagramSymbolNode(definition, creation)</i> validates the definition and returns a <i>type: 'symbol'</i> record. It saves <i>extensions.primeuiSymbol: &#123; id, config &#125;</i> and creates dynamic ports with IDs
                <i>$&#123;nodeId&#125;:$&#123;portKey&#125;</i>. <i>config</i> supports <i>fill</i>, <i>stroke</i> and <i>text</i>; other safe JSON keys remain application-owned. A text override applies to every text graphic. The helper does not
                register the definition or insert the node.
            </p>
            <p>
                The demos use these records in their initial models. To insert a new symbol into an existing editor through its current constraints, approval and Undo path, submit a composite command. This excerpt assumes a registered
                <i>definition</i> and an initialized <i>root</i>:
            </p>
        </app-docsectiontext>
        <app-code [code]="code1" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p>
                Use a new node ID for each insertion and inspect <i>result.status</i> and <i>result.diagnostics</i>. Existing model ports remain authoritative: changing a definition's port catalog does not add or remove saved node ports. An existing
                symbol port linked through <i>primeuiSymbolPort</i> uses the matching definition's scaled intrinsic point while that definition is available.
            </p>
            <p><strong>Registered and embedded definitions</strong></p>
            <p>
                The left Ticket node contains a symbol reference. The right contains the same reference plus <i>extensions.primeuiEmbeddedSymbol</i>. Choose <strong>Remove registration</strong>: the left reports unavailable artwork, while the right
                uses its embedded drawing. Restore registration to recover both drawings without editing the model.
            </p>
            <p>
                <i>register(definition)</i> validates, copies and freezes the definition, and returns a removal function. Registering the same ID replaces its runtime definition. An older removal function cannot remove the replacement.
                <strong>Update artwork</strong> demonstrates that replacement; registered artwork takes priority over embedded artwork. Removing it reveals the original embedded copy on the right.
            </p>
            <p>
                The embedded definition must pass validation and match the reference ID. It is used only when the registry has no matching definition. Invalid registered configuration does not fall through to a second embedded definition. Missing or
                invalid content remains inert, shows an unavailable notice, and retains the saved payload for recovery. Keep embedded artwork in the model when it needs to travel with that model; registration code and component instances are runtime
                resources. Dispose the application-owned registry and store on teardown.
            </p>
        </app-docsectiontext>
    `,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class SymbolsAnOriginalReusableSymbolDoc {
    code1 = {
        typescript: `import { createDiagramSymbolNode } from '@openng/optimus-ui/diagram';

const node = createDiagramSymbolNode(definition, {
    id: 'new-ticket',
    pageId: 'page',
    layerId: 'layer',
    bounds: { x: 0, y: 0, width: 180, height: 120 }
});
const result = root.session().connections.execute({
    kind: 'composite',
    operation: 'paste',
    nodes: [node],
    connectors: [],
    selectedIds: [node.id]
});`
    };

    readonly registry = createDiagramSymbolRegistry();
    private unregister = this.registry.register(ticket);
    readonly store = signal(createStore());
    readonly registered = signal(true);
    readonly feedback = signal('Both copies use the registered definition. The right copy also carries an embedded fallback.');

    constructor() {
        inject(DestroyRef).onDestroy(() => {
            this.unregister();
            this.registry.dispose();
            this.store().dispose();
        });
    }

    toggleRegistration(): void {
        if (this.registered()) this.unregister();
        else this.unregister = this.registry.register(ticket);

        this.registered.update((value) => !value);
        this.feedback.set(this.registered() ? 'Registration restored; saved nodes and history unchanged.' : 'Left: unavailable artwork. Right: original embedded fallback. Model unchanged.');
    }

    updateArtwork(): void {
        this.unregister = this.registry.register({ ...ticket, graphics: ticket.graphics.map((graphic) => (graphic.kind === 'text' ? { ...graphic, text: 'Updated' } : graphic)) });
        this.registered.set(true);
        this.feedback.set('Registered artwork overrides both copies. Removing it reveals the original embedded fallback on the right.');
    }

    transform(root: DiagramRoot, kind: 'resize' | 'rotate'): void {
        const command = kind === 'resize' ? { kind: 'resize' as const, scaleX: 1.1, scaleY: 1.1, anchor: 'center' as const } : { kind: 'rotate' as const, degrees: 15 };
        const result = root.session().edit(command, ['registered', 'embedded']);

        this.feedback.set(result.diagnostics[0]?.message ?? `${kind}: ${result.status}. Undo restores node geometry; registry changes remain runtime-only.`);
    }

    reset(): void {
        this.unregister();
        this.unregister = this.registry.register(ticket);
        const previous = this.store();

        this.store.set(createStore());
        previous.dispose();
        this.registered.set(true);
        this.feedback.set('Original registration, model and view restored.');
    }
}
