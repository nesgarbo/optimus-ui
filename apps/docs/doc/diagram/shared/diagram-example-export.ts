import { ChangeDetectionStrategy, Component, computed, input, viewChild } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ButtonDirective } from '@openng/optimus-ui/button';
import { DiagramOutputHost } from '@openng/optimus-ui/diagram';
import { Select } from '@openng/optimus-ui/select';

/** Output controls for the export demos: format and color scheme pickers, create and download buttons, and the status line. Place it inside a Diagram root. */
@Component({
    selector: 'diagram-example-export',
    standalone: true,
    imports: [FormsModule, DiagramOutputHost, ButtonDirective, Select],
    template: `<p-diagram-output-host #output="pDiagramOutputHost" [filename]="filename()" [baseOptions]="options">
        <div class="export-controls" role="group" aria-label="Export diagram" [attr.aria-busy]="output.busy()">
            <label [attr.for]="filename() + '-export-format'"
                >Format<p-select
                    [inputId]="filename() + '-export-format'"
                    ariaLabel="Export format"
                    [options]="formats"
                    optionLabel="label"
                    optionValue="value"
                    [ngModel]="output.format()"
                    (ngModelChange)="output.setFormat($event)"
                    [disabled]="output.busy()"
                    appendTo="body"
            /></label>
            <label [attr.for]="filename() + '-export-color-scheme'"
                >Color scheme<p-select
                    [inputId]="filename() + '-export-color-scheme'"
                    ariaLabel="Export color scheme"
                    [options]="output.colorSchemeChoices()"
                    optionLabel="label"
                    optionValue="value"
                    [ngModel]="output.colorScheme()"
                    (ngModelChange)="output.colorScheme.set($event)"
                    [disabled]="output.busy()"
                    appendTo="body"
            /></label>
            <button pButton type="button" (click)="output.format() === 'svg' ? output.createOutput() : output.downloadOutput()" [disabled]="!output.transportsReady() || output.busy()">
                {{ output.format() === 'svg' ? 'Create SVG' : 'Download PNG' }}
            </button>
            @if (output.format() === 'svg') {
                <button pButton type="button" severity="secondary" [outlined]="true" (click)="output.downloadOutput()" [disabled]="!output.transportsReady() || output.busy()">Download SVG</button>
            }
            @if (output.busy()) {
                <button pButton type="button" severity="secondary" [text]="true" (click)="output.cancelOutput()">Cancel export</button>
            }
        </div>
        @if (notice()) {
            <p class="export-notice">{{ notice() }}</p>
        }
        <p role="status" aria-live="polite">{{ output.status() }}</p>
        @if (error()) {
            <p class="export-error" role="alert">{{ error() }}</p>
        }
    </p-diagram-output-host>`,
    styles: `
        :host {
            display: block;
            min-width: 0;
            padding: 1rem;
            border-bottom: 1px solid var(--p-content-border-color);
            background: var(--p-content-background);
            color: var(--p-text-color);
        }
        .export-controls {
            display: flex;
            flex-wrap: wrap;
            align-items: end;
            gap: 0.75rem;
        }
        label {
            display: grid;
            gap: 0.35rem;
            font-size: 0.8rem;
        }
        p {
            margin: 0.65rem 0 0;
            font-size: 0.8rem;
            line-height: 1.5;
        }
        .export-notice {
            color: var(--p-text-muted-color);
        }
        .export-error {
            color: light-dark(#b91c1c, #fca5a5);
        }
    `,
    changeDetection: ChangeDetectionStrategy.OnPush,
    host: { '(keydown)': '$event.stopPropagation()' }
})
export class DiagramExampleExport {
    readonly filename = input('diagram');
    readonly notice = input('');
    readonly options = { padding: 16 };
    readonly formats = [
        { label: 'SVG', value: 'svg' },
        { label: 'PNG', value: 'png' }
    ];
    readonly output = viewChild.required(DiagramOutputHost);
    readonly error = computed(() => {
        const output = this.output();

        return output.diagnostics().find((item) => item.severity === 'error')?.message || output.svgExport()?.downloadError() || output.rasterExport()?.downloadError() || '';
    });
}
