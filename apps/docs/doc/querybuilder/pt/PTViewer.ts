import { AppDocPtViewer, getPTOptions } from '@/components/doc/app.docptviewer';
import { CommonModule } from '@angular/common';
import { Component } from '@angular/core';
import { QueryBuilder } from '@openng/optimus-ui/querybuilder';
import type { QueryBuilderColumn, RuleModel } from '@openng/optimus-ui/types/querybuilder';

@Component({
    selector: 'querybuilder-pt-viewer',
    standalone: true,
    imports: [CommonModule, AppDocPtViewer, QueryBuilder],
    template: `
        <app-docptviewer [docs]="docs">
            <p-querybuilder [columns]="columns" [rule]="rule" [allowValidation]="true" />
        </app-docptviewer>
    `
})
export class PTViewer {
    columns: QueryBuilderColumn[] = [
        { field: 'name', label: 'Name', type: 'string' },
        { field: 'age', label: 'Age', type: 'number' }
    ];

    rule: RuleModel = {
        condition: 'and',
        rules: [
            { field: 'name', operator: 'startswith', value: 'Ma', type: 'string' },
            { field: 'age', operator: 'greaterthan', value: null, type: 'number' }
        ]
    };

    docs = [
        {
            data: getPTOptions('QueryBuilder'),
            key: 'QueryBuilder'
        }
    ];
}
