import { ChangeDetectionStrategy, Component, provideZonelessChangeDetection, signal, viewChild } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { DiagramModel, DiagramRasterOptions } from '@openng/optimus-ui/types/diagram';
import { exportDiagramSvg } from '../core/export-svg';
import { DiagramModule } from '../diagram-module';
import { DiagramViewport } from '../diagram-viewport';
import { DiagramPrint, DiagramRasterExport, DiagramSvgExport, diagramOutputFilename } from './ui-export';

const model = (): DiagramModel => ({
    schemaVersion: 1,
    id: 'export-test',
    pages: [
        { id: 'page', name: 'One' },
        { id: 'other', name: 'Two' }
    ],
    layers: [
        { id: 'layer', pageId: 'page', name: 'L' },
        { id: 'layer2', pageId: 'other', name: 'L2' }
    ],
    nodes: [
        { id: 'card', type: 'card', pageId: 'page', layerId: 'layer', bounds: { x: 20, y: 20, width: 180, height: 100 }, rotation: 0, ports: [], labels: [], data: { title: 'Ada Lovelace' } },
        { id: 'plain', type: 'card', pageId: 'other', layerId: 'layer2', bounds: { x: 0, y: 0, width: 100, height: 50 }, rotation: 0, ports: [], labels: [] }
    ],
    connectors: []
});

@Component({
    standalone: true,
    imports: [DiagramModule, DiagramSvgExport, DiagramRasterExport, DiagramPrint],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <p-diagram-root [value]="value" pageId="page" [editingOptions]="{ readOnly: true }">
            <article *pDiagramNodeDef="'card'; let node = node" class="card" style="box-sizing: border-box; width: 100%; height: 100%; padding: 8px; background: #e0f2fe; color: #0f172a; border-radius: 6px">
                <strong class="title" style="font-size: 17px">{{ node.data?.['title'] }}</strong>
                <svg class="art" width="20" height="10" viewBox="0 0 20 10"><path d="M0 8L20 2" stroke="currentColor" fill="none" /></svg>
            </article>
            <p-diagram-viewport #view="pDiagramViewport" [autoFit]="true" style="display: block; width: 600px; height: 300px; background: #f8fafc" />
            <p-diagram-svg-export #rooted [value]="value" [options]="options()" />
        </p-diagram-root>
        <p-diagram-svg-export [value]="value" [options]="options()" [source]="view.exportSource()" filename="out" (downloaded)="downloads.push($event.filename)" />
        <p-diagram-svg-export #detached [value]="value" [options]="detachedOptions()" filename="d.svg" />
        <p-diagram-raster-export [value]="value" [options]="options()" [source]="view.exportSource()" [raster]="raster()" filename="out" (downloaded)="downloads.push($event.filename)" />
        <p-diagram-print [value]="value" [options]="options()" [source]="view.exportSource()" [printOptions]="{ mode: 'fit' }" />
    `
})
class Host {
    readonly view = viewChild.required(DiagramViewport);
    readonly svg = viewChild.required<DiagramSvgExport>('rooted');
    readonly detached = viewChild.required<DiagramSvgExport>('detached');
    readonly rasterExport = viewChild.required(DiagramRasterExport);
    readonly print = viewChild.required(DiagramPrint);
    readonly value = model();
    readonly options = signal<Record<string, unknown>>({ pageIds: ['page'], padding: 8 });
    readonly detachedOptions = signal<Record<string, unknown>>({ pageIds: ['page'] });
    readonly raster = signal<DiagramRasterOptions>({ format: 'png' });
    readonly downloads: string[] = [];
}

describe('Diagram rendered export', () => {
    let fixture: ComponentFixture<Host>;
    let host: Host;
    let clicks: string[];

    beforeEach(async () => {
        await TestBed.configureTestingModule({ imports: [Host], providers: [provideZonelessChangeDetection()] }).compileComponents();
        fixture = TestBed.createComponent(Host);
        host = fixture.componentInstance;
        document.body.appendChild(fixture.nativeElement);
        await fixture.whenStable();
        await new Promise((resolve) => setTimeout(resolve, 60));
        clicks = [];
        vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function (this: HTMLAnchorElement) {
            clicks.push(this.download);
        });
    });

    afterEach(() => {
        fixture.destroy();
        document.querySelectorAll('iframe[title="Diagram print"]').forEach((frame) => frame.remove());
    });

    it('captures the template with its computed styles through the handle of the viewport', async () => {
        const result = await exportDiagramSvg(host.value, { pageIds: ['page'] }, host.view().exportSource());

        expect(JSON.stringify(result.diagnostics)).toBe('[]');
        expect(result.ok).toBe(true);

        const svg = result.ok ? result.value[0].svg : '';

        expect(svg).toContain('<foreignObject');
        expect(svg).toContain('Ada Lovelace');
        expect(svg).toContain('border-top-left-radius:6px');
        expect(svg).toMatch(/background-color:\s*rgb\(224, 242, 254\)/);
        expect(svg).toContain('<path');
    });

    it('selects the unique viewport of the root for a control inside it', async () => {
        const result = await host.svg().export();

        expect(result.ok).toBe(true);
        expect(result.ok && result.value[0].svg).toContain('<foreignObject');
    });

    it('keeps a control outside the root detached, without foreignObject', async () => {
        const result = await host.detached().export();

        expect(result.ok).toBe(true);
        expect(result.ok && result.value[0].svg).not.toContain('<foreignObject');
    });

    it('fails with a specific code for a theme object, a geometry override and a conflicting edge layer', async () => {
        const source = host.view().exportSource();
        const code = async (options: Record<string, unknown>) => (await exportDiagramSvg(host.value, options, source)).diagnostics[0].code;

        expect(await code({ theme: {} })).toBe('render-unsupported-theme');
        expect(await code({ geometry: { modelId: 'export-test' } })).toBe('render-unsupported-option');
        expect(await code({ edgeLayer: 'above' })).toBe('render-invalid-options');
        expect(await code({ colorScheme: 'sepia' })).toBe('render-invalid-options');
    });

    it('rejects a model that is not the one the source renders', async () => {
        const result = await exportDiagramSvg({ ...host.value, nodes: [] }, {}, host.view().exportSource());

        expect(result.ok).toBe(false);
        expect(result.diagnostics[0].code).toBe('render-source-mismatch');
    });

    it('expires the handle with the viewport', async () => {
        const source = host.view().exportSource();

        fixture.destroy();

        const result = await exportDiagramSvg(host.value, {}, source);

        expect(result.ok).toBe(false);
        expect(result.diagnostics[0].code).toBe('render-source-expired');
    });

    it('renders a PNG of the captured template and downloads it with the right extension', async () => {
        const result = await host.rasterExport().export();

        expect(result.ok).toBe(true);
        expect(result.ok && result.value.tiles).toBe(1);

        await host.rasterExport().download();

        expect(clicks).toEqual(['out.png']);
    });

    it('streams tiles to an awaited consumer and refuses to download a tiled output', async () => {
        host.raster.set({ format: 'png', mode: 'tiles', tileSize: 64 });
        await fixture.whenStable();

        const seen: number[] = [];
        const result = await host.rasterExport().export(async (chunk) => {
            seen.push(chunk.tile.index);
            await Promise.resolve();
        });

        expect(result.ok).toBe(true);
        expect(seen.length).toBeGreaterThan(1);
        expect(seen).toEqual([...seen].sort((a, b) => a - b));

        await host.rasterExport().download();

        expect(host.rasterExport().downloadError()).toContain('tiled');
    });

    it('needs an opaque background for JPEG', async () => {
        host.raster.set({ format: 'jpeg' });
        await fixture.whenStable();

        expect((await host.rasterExport().export()).ok).toBe(false);

        host.raster.set({ format: 'jpeg', background: '#ffffff' });
        await fixture.whenStable();

        expect((await host.rasterExport().export()).ok).toBe(true);
    });

    it('prepares sheets in an isolated iframe, then releases them on cancel', async () => {
        const result = await host.print().prepare();

        expect(result.ok).toBe(true);
        expect(result.ok && result.value.pages).toHaveLength(1);
        expect(host.print().state()).toBe('ready');
        expect(document.querySelectorAll('iframe[title="Diagram print"]')).toHaveLength(1);

        host.print().cancel();

        expect(host.print().state()).toBe('idle');
        expect(document.querySelectorAll('iframe[title="Diagram print"]')).toHaveLength(0);
    });

    it('does not print until a sheet is ready', () => {
        const spy = vi.spyOn(window, 'print').mockImplementation(() => undefined);

        host.print().print();

        expect(host.print().state()).toBe('idle');
        expect(spy).not.toHaveBeenCalled();
    });
});

describe('diagramOutputFilename', () => {
    it('removes path and control characters, bounds the length and adds the extension', () => {
        expect(diagramOutputFilename('a/b\\c:d', ['svg'], 'x.svg')).toBe('abcd.svg');
        expect(diagramOutputFilename('REVIEW.SVG', ['svg'], 'x.svg')).toBe('REVIEW.SVG');
        expect(diagramOutputFilename('///', ['png'], 'diagram.png')).toBe('diagram.png');
        expect(diagramOutputFilename('x'.repeat(500), ['png'], 'd.png').length).toBeLessThanOrEqual(124);
    });
});
