import { ChangeDetectionStrategy, Component, computed, inject, ViewEncapsulation } from '@angular/core';
import { Bind } from '@openng/optimus-ui/bind';
import type { PdfFormField, PdfFormValues } from '@openng/optimus-ui/types/pdfeditor';
import { PDF_EDITOR } from './pdf-context';

/**
 * The fields of the form of the page, drawn as real inputs over the places the file puts them, so that they take the keyboard,
 * the focus and the screen reader as any form does. The values are the editor's `formValues`; a field with no value there shows
 * what the file holds.
 *
 * @group Components
 */
@Component({
    selector: 'p-pdfeditor-fields',
    standalone: true,
    imports: [Bind],
    template: `
        <div [class]="ctx.cx('fields')">
            @for (f of pageFields(); track $index) {
                @switch (f.type) {
                    @case ('text') {
                        @if (f.multiline) {
                            <textarea
                                [class]="ctx.cx('field')"
                                [pBind]="ctx.ptm('field')"
                                [style]="fieldStyle(f)"
                                [attr.aria-label]="f.name"
                                [attr.aria-required]="f.required || null"
                                [disabled]="f.readOnly || ctx.readonly()"
                                [value]="textValue(f)"
                                (input)="ctx.setFormValue(f.name, $any($event.target).value)"
                            ></textarea>
                        } @else {
                            <input
                                type="text"
                                [class]="ctx.cx('field')"
                                [pBind]="ctx.ptm('field')"
                                [style]="fieldStyle(f)"
                                [attr.aria-label]="f.name"
                                [attr.aria-required]="f.required || null"
                                [disabled]="f.readOnly || ctx.readonly()"
                                [value]="textValue(f)"
                                (input)="ctx.setFormValue(f.name, $any($event.target).value)"
                            />
                        }
                    }
                    @case ('checkbox') {
                        <input
                            type="checkbox"
                            [class]="ctx.cx('field')"
                            [pBind]="ctx.ptm('field')"
                            [style]="fieldStyle(f)"
                            [attr.aria-label]="f.name"
                            [disabled]="f.readOnly || ctx.readonly()"
                            [checked]="formValue(f) === true"
                            (change)="ctx.setFormValue(f.name, $any($event.target).checked)"
                        />
                    }
                    @case ('radio') {
                        <input
                            type="radio"
                            [class]="ctx.cx('field')"
                            [pBind]="ctx.ptm('field')"
                            [style]="fieldStyle(f)"
                            [attr.aria-label]="f.name + ': ' + f.option"
                            [disabled]="f.readOnly || ctx.readonly()"
                            [checked]="formValue(f) === f.option"
                            (change)="ctx.setFormValue(f.name, f.option ?? '')"
                        />
                    }
                    @case ('dropdown') {
                        <select [class]="ctx.cx('field')" [pBind]="ctx.ptm('field')" [style]="fieldStyle(f)" [attr.aria-label]="f.name" [disabled]="f.readOnly || ctx.readonly()" (change)="ctx.setFormValue(f.name, $any($event.target).value)">
                            <option value="" [selected]="!formValue(f)"></option>
                            @for (o of f.options; track o) {
                                <option [value]="o" [selected]="formValue(f) === o">{{ o }}</option>
                            }
                        </select>
                    }
                    @case ('list') {
                        <select
                            [class]="ctx.cx('field')"
                            [pBind]="ctx.ptm('field')"
                            [style]="fieldStyle(f)"
                            multiple
                            [attr.aria-label]="f.name"
                            [disabled]="f.readOnly || ctx.readonly()"
                            (change)="ctx.setFormValue(f.name, selectedOptions($any($event.target)))"
                        >
                            @for (o of f.options; track o) {
                                <option [value]="o" [selected]="listValue(f).includes(o)">{{ o }}</option>
                            }
                        </select>
                    }
                }
            }
        </div>
    `,
    changeDetection: ChangeDetectionStrategy.OnPush,
    encapsulation: ViewEncapsulation.None,
    host: { style: 'display: contents' }
})
export class PdfFieldLayer {
    protected readonly ctx = inject(PDF_EDITOR);

    protected readonly pageFields = computed(() => this.ctx.fields().filter((f) => f.page === this.ctx.pageIndex()));

    protected fieldStyle(f: PdfFormField): Record<string, string> {
        const s = this.ctx.scale();

        return { left: `${f.x * s}px`, top: `${f.y * s}px`, width: `${f.width * s}px`, height: `${f.height * s}px`, 'font-size': `${Math.max(Math.min(f.height * s * 0.7, 16 * s), 8)}px` };
    }

    protected formValue(f: PdfFormField): PdfFormValues[string] {
        const values = this.ctx.formValues();

        return f.name in values ? values[f.name] : f.value;
    }

    protected textValue(f: PdfFormField): string {
        const v = this.formValue(f);

        return typeof v === 'string' ? v : '';
    }

    protected listValue(f: PdfFormField): string[] {
        const v = this.formValue(f);

        return Array.isArray(v) ? v : typeof v === 'string' && v ? [v] : [];
    }

    protected selectedOptions(select: HTMLSelectElement): string[] {
        return Array.from(select.selectedOptions).map((o) => o.value);
    }
}
