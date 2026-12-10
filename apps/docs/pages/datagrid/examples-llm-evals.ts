import { Component } from '@angular/core';
import { AppDoc } from '@/components/doc/app.doc';
import { DgExamplesLlmEvalsDoc } from '@/doc/datagrid/sections/examples/llm-evals-doc';

@Component({
    template: `<app-doc
        docTitle="Angular DataGrid LLM Evaluation Runs - Optimus UI"
        header="DataGrid - LLM Evaluation Runs"
        description="Sixty thousand judged samples across six models and five datasets, a run streaming in while the desk reads, and the same rows pivoted into a model by dataset scorecard."
        [docs]="docs"
    ></app-doc>`,
    standalone: true,
    imports: [AppDoc]
})
export class DataGridExamplesLlmEvalsDemo {
    docs = [{ id: 'llm-evals', label: 'LLM Evaluation Runs', component: DgExamplesLlmEvalsDoc }];
}
