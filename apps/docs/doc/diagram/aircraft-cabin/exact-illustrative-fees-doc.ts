import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'diagram-aircraft-cabin-fees-doc',
    standalone: true,
    imports: [AppDocSectionText],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>
                Fees are integers in USD minor units for every selection and sum; only the final integer is formatted as dollars. Forward adds 1000 units and Main adds none. Window adds 500, aisle adds 300 and middle adds none. The extra-space rows 1
                and 9 add 1800. The values are for demonstration, not an airline price or eligibility policy.
            </p>
            <p>For example 2A costs 1500 units and 2B costs 1000, which totals 2500 ($25.00). Seats 1D and 1E total 5900 ($59.00). No floating-point dollars are accumulated.</p>
        </app-docsectiontext>
    `
})
export class AircraftCabinFeesDoc {}
