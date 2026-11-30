import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'diagram-data-pipeline-lab-adapt-doc',
    standalone: true,
    imports: [AppDocSectionText],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>
                The example is one component with six helpers beside it: <i>fixture.ts</i>, <i>evaluate.ts</i>, <i>run.ts</i>, <i>pipeline-trace.ts</i>, <i>pipeline-icon.ts</i> and <i>styles.ts</i>. Keep them in one folder and update the imports
                together. Follow the first diagram of the architecture page for package and theme setup. The consumer uses Angular forms and the Optimus UI Button, Select, Checkbox and InputText, and the icons are PrimeIcons classes. The styles
                inherit the surface and primary tokens of the host.
            </p>
            <p>
                <i>BATCHES</i> accepts 1 to 36 unique bounded orders per preset, with string SKU and channel, integer quantities from -100 to 100 and a boolean payment state; non-positive quantities reach validation on purpose so the reject story
                stays visible. <i>PRODUCTS</i> accepts 1 to 12 unique SKUs with names, categories, a boolean availability and integer prices from 0 to 100,000,000 cents. Change <i>PORTS</i>, <i>OPERATORS</i>, the fixture and the evaluator together to
                write another finite scenario; the evaluator allows at most ten known operators and twenty-four connections. These limits are choices of the example and not of Diagram.
            </p>
            <p>
                This is an illustrative in-memory workbench with no backend, persistence, order processing, accounting or output adapter. Authored placement is not automatic layout or obstacle avoidance, and dragging can overlap paths. Custom Angular
                content makes no portable export-fidelity claim. The inspector overlays the canvas at wide and narrow sizes; opening and closing it keeps the page position and the drawing area, its content scrolls inside the panel and keyboard focus
                moves without scrolling the page.
            </p>
        </app-docsectiontext>
    `
})
export class DataPipelineLabAdaptDoc {}
