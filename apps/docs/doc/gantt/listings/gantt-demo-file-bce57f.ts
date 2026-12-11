import { Code } from '@/domain/code';

export const code: Code = {
    typescript: `import { ChangeDetectionStrategy, Component, input, output, signal } from '@angular/core';
import { FileUpload, type FileUploadHandlerEvent } from '@openng/optimus-ui/fileupload';

@Component({
    selector: 'gantt-demo-file',
    imports: [FileUpload],
    standalone: true,
    template: \`<div class="flex min-w-0 items-center gap-2">
        <p-fileupload #picker mode="basic" [chooseLabel]="label()" [accept]="accept()" [disabled]="disabled()" [maxFileSize]="maxFileSize()" [customUpload]="true" [auto]="true" (uploadHandler)="select($event, picker)" />
        @if (fileName()) {
            <span class="max-w-40 min-w-0 truncate text-xs text-muted-color" [title]="fileName()">{{ fileName() }}</span>
        }
    </div>\`,
    changeDetection: ChangeDetectionStrategy.OnPush,
    host: { class: 'block min-w-0 max-w-full' }
})
export class GanttDemoFile {
    readonly workflow = input(false);
    readonly label = input('Choose local file');
    readonly accept = input('');
    readonly disabled = input(false);
    readonly maxFileSize = input<number>();
    readonly selected = output<File>();
    protected readonly fileName = signal('');

    protected select(event: FileUploadHandlerEvent, picker: FileUpload): void {
        const file = event.files[0];

        if (file) {
            this.fileName.set(file.name);
            this.selected.emit(file);
        }

        picker.clear();
    }
}`
};
