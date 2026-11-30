import { ChangeDetectionStrategy, Component, DestroyRef, inject, signal } from '@angular/core';
import { ButtonDirective } from '@openng/optimus-ui/button';
import { DiagramCommandButton, DiagramModule, createDiagramStore, createDiagramSymbolNode, createDiagramSymbolRegistry, importDiagramSymbolSvg } from '@openng/optimus-ui/diagram';
import type { DiagramSymbolDefinition } from '@openng/optimus-ui/types/diagram';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

const svgSource =
    '<svg viewBox="0 0 120 80"><rect x="1" y="1" width="118" height="78" rx="8" fill="nodeFill" stroke="currentColor"/><path d="M 12 16 L 60 45 L 108 16 M 12 64 L 44 38 M 108 64 L 76 38" fill="none" stroke="currentColor" stroke-width="3"/></svg>';
const svgMetadata = { id: 'example.envelope', name: 'Envelope', description: 'Original envelope imported through the restricted SVG profile.', category: 'Assets', ports: [] };
const envelope = importDiagramSymbolSvg(svgSource, svgMetadata);

const png =
    'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAABAAAAAQCAIAAACQkWg2AAABwElEQVR4nA3LobJFUAAAwPcRN8uyLMsnGkkQJCOeaCRBkHbEE40kiqLPerbv3y/IgjwogjKoghA0QRcMQQzmYA0EKTiDv18tq+W1olbWqlqoNbWuNtRiba6tNbVUO+svtLJW3ipaZatqhVbT6lpDK7bm1trSSq2z/UIv6+W9olf2ql7oNb2uN/Rib+6tPb3UO/svjLJRPipG5agahVEz6kbDKI7m0ToySqNz/EKURXlURGVURSFqoi4aohjN0RqJUnTGL0yyST4pJuWkmoRJM+kmwyRO5sk6MUmTc/rCIlvki2JRLqpFWDSLbjEs4mJerAuLtDiXL2yyTb4pNuWm2oRNs+k2wyZu5s26sUmbc/vCLtvlu2JX7qpd2DW7bjfs4m7erTu7tDv3LyRZkidFUiZVEpIm6ZIhicmcrIkkJWf6wiE75IfiUB6qQzg0h+4wHOJhPqwHh3Q4jy9cskt+KS7lpbqES3PpLsMlXubLenFJl/P6wi275bfiVt6qW7g1t+423OJtvq03t3Q77y88skf+KB7lo3qER/PoHsMjPubH+vBIj/P5wit75a/iVb6qV3g1r+41vOJrfq0vr/Q6X/9tBoEQKfbq9wAAAABJRU5ErkJggg==';

const damagedPng =
    'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAABAAAAAQCP8AAACQkWg2AAABwElEQVR4nA3LobJFUAAAwPcRN8uyLMsnGkkQJCOeaCRBkHbEE40kiqLPerbv3y/IgjwogjKoghA0QRcMQQzmYA0EKTiDv18tq+W1olbWqlqoNbWuNtRiba6tNbVUO+svtLJW3ipaZatqhVbT6lpDK7bm1trSSq2z/UIv6+W9olf2ql7oNb2uN/Rib+6tPb3UO/svjLJRPipG5agahVEz6kbDKI7m0ToySqNz/EKURXlURGVURSFqoi4aohjN0RqJUnTGL0yyST4pJuWkmoRJM+kmwyRO5sk6MUmTc/rCIlvki2JRLqpFWDSLbjEs4mJerAuLtDiXL2yyTb4pNuWm2oRNs+k2wyZu5s26sUmbc/vCLtvlu2JX7qpd2DW7bjfs4m7erTu7tDv3LyRZkidFUiZVEpIm6ZIhicmcrIkkJWf6wiE75IfiUB6qQzg0h+4wHOJhPqwHh3Q4jy9cskt+KS7lpbqES3PpLsMlXubLenFJl/P6wi275bfiVt6qW7g1t+423OJtvq03t3Q77y88skf+KB7lo3qER/PoHsMjPubH+vBIj/P5wit75a/iVb6qV3g1r+41vOJrfq0vr/Q6X/9tBoEQKfbq9wAAAABJRU5ErkJggg==';
const tile: DiagramSymbolDefinition = {
    id: 'example.tile',
    name: 'Raster tile',
    description: 'Original embedded PNG tile.',
    category: 'Assets',
    width: 120,
    height: 80,
    boundary: 'rectangle',
    ports: [],
    graphics: [{ key: 'image', kind: 'image', x: 0, y: 0, width: 120, height: 80, source: png }]
};

function createStore() {
    const nodes = [
        createDiagramSymbolNode(envelope, { id: 'svg', pageId: 'page', layerId: 'layer', bounds: { x: 0, y: 0, width: 180, height: 120 } }),
        createDiagramSymbolNode(tile, { id: 'png', pageId: 'page', layerId: 'layer', bounds: { x: 260, y: 0, width: 180, height: 120 } })
    ];
    const result = createDiagramStore({ schemaVersion: 1, id: 'symbol-assets', pages: [{ id: 'page', name: 'Symbols' }], layers: [{ id: 'layer', pageId: 'page', name: 'Artwork' }], nodes, connectors: [] });

    if (result.ok === false) throw new Error('Invalid symbol model.');

    return result.value;
}

@Component({
    selector: 'diagram-symbols-supported-svg-and-png-assets-doc',
    imports: [AppCode, AppDocSectionText, DiagramModule, DiagramCommandButton, ButtonDirective],
    standalone: true,
    template: `
        <app-docsectiontext>
            <p>
                The next example imports an original envelope through the restricted SVG profile and registers an embedded static PNG. <strong>Reject unsafe SVG</strong> shows an import failure without replacing the current artwork.
                <strong>Reject external image</strong> shows registration validation keeping the existing PNG. <strong>Use damaged PNG</strong> shows browser decode recovery; <strong>Restore PNG</strong> supplies the valid source again.
            </p>
        </app-docsectiontext>
        <div class="card p-0! overflow-hidden">
            @for (current of [store()]; track current) {
                <p-diagram-root [navigationOptions]="{ fitMaxZoom: 1.15 }" [store]="current" pageId="page" [symbols]="registry">
                    <div class="controls p-4 m-0 flex flex-wrap items-end gap-3 min-w-0" role="group" aria-label="Supported symbol assets controls">
                        <div class="editing-controls flex flex-wrap items-end gap-2 min-w-0 max-[600px]:w-full">
                            <button pButton severity="secondary" class="demo-action" type="button" [outlined]="true" (click)="rejectUnsafeSvg()">Reject unsafe SVG</button
                            ><button pButton severity="secondary" class="demo-action" type="button" [outlined]="true" (click)="rejectExternalImage()">Reject external image</button
                            ><button pButton class="demo-action" type="button" [outlined]="!damaged()" [attr.aria-pressed]="damaged()" (click)="toggleImage()">{{ damaged() ? 'Restore PNG' : 'Use damaged PNG' }}</button>
                        </div>
                        <div class="secondary-controls flex flex-wrap items-end gap-2 min-w-0 max-[600px]:w-full" role="group" aria-label="History, view and reset">
                            <button pButton severity="secondary" class="demo-action" type="button" [outlined]="true" pDiagramCommand="fit">Fit</button
                            ><button pButton severity="secondary" class="demo-action" type="button" [outlined]="true" (click)="reset()">Reset</button>
                        </div>
                    </div>
                    <p class="guidance px-4 pt-0 pb-4 m-0 wrap-anywhere">Unsupported SVG is rejected before registration. PNG structure validation and browser decoding are separate; a decode failure has a visible recovery state.</p>
                    <p-diagram-viewport class="min-h-[560px]! text-sm leading-[1.4] max-[600px]:min-h-[420px]!" label="Supported symbol assets" [autoFit]="true" />
                    <p class="feedback px-4 py-3 m-0 wrap-anywhere max-h-24 overflow-auto text-sm leading-normal" role="status" aria-live="polite">{{ feedback() }}</p>
                </p-diagram-root>
            }
        </div>
        <app-code></app-code>
        <app-docsectiontext>
            <div class="doc-tablewrapper">
                <table class="doc-table">
                    <thead>
                        <tr>
                            <th>Asset</th>
                            <th>Supported profile</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr>
                            <td>SVG source</td>
                            <td>One explicit <i>svg</i> root with <i>viewBox="0 0 width height"</i>; flat self-closing <i>path</i>, <i>rect</i>, <i>ellipse</i>, and plain <i>text</i> elements</td>
                        </tr>
                        <tr>
                            <td>SVG attributes</td>
                            <td>Double-quoted allowlisted geometry/paint attributes; optional <i>xmlns</i>; transforms use one <i>matrix(a b c d e f)</i></td>
                        </tr>
                        <tr>
                            <td>PNG graphic</td>
                            <td><i>kind: 'image'</i> with a <i>data:image/png;base64,</i> source containing a bounded static PNG</td>
                        </tr>
                    </tbody>
                </table>
            </div>
            <p>
                SVG import rejects nesting, scripts, event handlers, styles, references, entities, comments and declarations. It does not import SVG <i>image</i> elements. Use the symbol graphic API to include a supported PNG instead. The importer
                supports <i>opacity</i> and matrix transforms; <i>strokeDash</i> is available in graphic definitions, not as an imported <i>stroke-dasharray</i> attribute.
            </p>
            <p>
                PNG validation accepts the static container profile with <i>IHDR</i>, <i>IDAT</i>, <i>IEND</i> and optional <i>PLTE</i>/<i>tRNS</i> chunks. Images must be noninterlaced with standard compression/filter methods, at most 1 MiB of
                decoded container bytes and 4,194,304 pixels. Remote URLs, SVG data URLs, JPEG, animated PNG and unsupported chunks are rejected. Container validation is separate from browser pixel decoding: a structurally accepted but undecodable
                image shows <strong>Image could not be decoded</strong>. Replacing the source clears that failure after a successful load/decode.
            </p>
            <p>
                <i>importDiagramSymbolSvg(source, metadata)</i> throws on an unsupported asset before registration. <i>registry.register()</i> also throws on an invalid definition. Catch these errors before replacing your application's valid artwork.
                The exported <i>DIAGRAM_SYMBOL_LIMITS</i> includes the other bounds: 256 graphics, 64 ports, 32,768 path characters, 1024 path commands, 131,072 SVG characters and 512 registrations. These are supported-profile limits, not an
                arbitrary image loader.
            </p>
        </app-docsectiontext>
    `,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class SymbolsSupportedSvgAndPngAssetsDoc {
    readonly registry = createDiagramSymbolRegistry();
    readonly store = signal(createStore());
    readonly damaged = signal(false);
    readonly feedback = signal('Supported SVG at left; embedded static PNG at right.');

    constructor() {
        this.registry.register(envelope);
        this.registry.register(tile);
        inject(DestroyRef).onDestroy(() => {
            this.registry.dispose();
            this.store().dispose();
        });
    }

    rejectUnsafeSvg(): void {
        try {
            importDiagramSymbolSvg('<svg viewBox="0 0 120 80"><script>alert(1)</script></svg>', svgMetadata);
            this.feedback.set('Unexpected import acceptance.');
        } catch (error) {
            this.feedback.set(`${error instanceof Error ? error.message : 'SVG rejected.'} Existing artwork is unchanged.`);
        }
    }

    rejectExternalImage(): void {
        try {
            this.registry.register({ ...tile, graphics: [{ key: 'image', kind: 'image', x: 0, y: 0, width: 120, height: 80, source: 'https://example.invalid/tile.png' }] });
            this.feedback.set('Unexpected registration acceptance.');
        } catch (error) {
            this.feedback.set(`${error instanceof Error ? error.message : 'Image rejected.'} Existing PNG registration is unchanged.`);
        }
    }

    toggleImage(): void {
        const damaged = !this.damaged();

        this.registry.register({ ...tile, graphics: [{ key: 'image', kind: 'image', x: 0, y: 0, width: 120, height: 80, source: damaged ? damagedPng : png }] });
        this.damaged.set(damaged);
        this.feedback.set(damaged ? 'Damaged PNG selected. The node reports decode failure when the browser rejects it.' : 'Valid PNG restored; the failure clears after a successful decode.');
    }

    reset(): void {
        this.registry.register(envelope);
        this.registry.register(tile);
        const previous = this.store();

        this.store.set(createStore());
        previous.dispose();
        this.damaged.set(false);
        this.feedback.set('Original SVG, PNG, model and view restored.');
    }
}
