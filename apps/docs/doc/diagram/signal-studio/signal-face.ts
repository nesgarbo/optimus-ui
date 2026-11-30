import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';

@Component({
    selector: 'signal-face',
    template: `<svg viewBox="0 0 200 90" aria-hidden="true" class="signal-face">
        <path d="M0 45 H200 M50 0 V90 M100 0 V90 M150 0 V90" class="signal-face-grid" />
        @switch (id()) {
            @case ('sequence') {
                @for (sequenceStep of sequenceSteps; track sequenceStep) {
                    @let note = notes()[sequenceStep];
                    <rect [attr.x]="$index * 25 + 3" [attr.y]="note ? 78 - (note - 45) * 1.8 : 75" width="17" [attr.height]="note ? (note - 45) * 1.8 : 3" rx="2" [class.signal-face-current]="step() === sequenceStep" />
                }
            }
            @case ('mixer') {
                <path d="M4 20 H58 Q78 20 92 45 H196 M4 70 H58 Q78 70 92 45" class="signal-face-wire" />
                <circle cx="35" cy="20" [attr.r]="6 + (100 - value('blend', 32)) / 12" />
                <circle cx="35" cy="70" [attr.r]="6 + value('blend', 32) / 12" />
                <circle cx="145" cy="45" r="19" class="signal-face-ring" />
            }
            @case ('filter') {
                <path [attr.d]="filterPath()" class="signal-face-line" />
                <text x="8" y="85">120 Hz</text>
                <text x="153" y="85">8 kHz</text>
            }
            @case ('echo') {
                @for (bar of [0, 1, 2, 3, 4, 5]; track bar) {
                    <path [attr.d]="'M' + (bar * 34 + 8) + ' 76 V' + (10 + bar * (12 - value('feedback', 28) / 12))" class="signal-face-line" [style.opacity]="1 - bar * 0.13" />
                }
            }
            @case ('output') {
                @for (bar of [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11]; track bar) {
                    <rect [attr.x]="bar * 16 + 3" y="15" width="10" height="60" rx="2" [style.opacity]="level() * 75 > bar ? 1 : 0.12" />
                }
            }
            @default {
                <path [attr.d]="wavePath()" class="signal-face-line" />
            }
        }
    </svg>`,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class SignalFace {
    readonly sequenceSteps = [0, 1, 2, 3, 4, 5, 6, 7];
    readonly id = input('osc-a');
    readonly data = input<Record<string, unknown>>({});
    readonly step = input(-1);
    readonly level = input(0);
    readonly notes = computed(() => (this.data()['notes'] as number[] | undefined) ?? [60, 64, 67, 72, 67, 64, 62, 67]);
    value(key: string, fallback: number): number {
        return typeof this.data()[key] === 'number' ? (this.data()[key] as number) : fallback;
    }
    readonly filterPath = computed(() => {
        const cutoff = 30 + (Math.log2(this.value('cutoff', 2400) / 120) / 6.1) * 120;

        return 'M0 18 H' + (cutoff - 12) + ' Q' + cutoff + ' ' + (18 - this.value('resonance', 1.2) * 2) + ' ' + (cutoff + 8) + ' 25 Q' + (cutoff + 24) + ' 74 198 75';
    });
    readonly wavePath = computed(() => {
        const wave = this.id() === 'lfo' ? 'sine' : this.data()['wave'];

        return Array.from({ length: 161 }, (_, i) => {
            const phase = (i / 160) * 3;
            const fraction = phase % 1;
            const y = wave === 'square' ? (fraction < 0.5 ? 1 : -1) : wave === 'sawtooth' ? 2 * fraction - 1 : wave === 'triangle' ? 1 - 4 * Math.abs(fraction - 0.5) : Math.sin(phase * Math.PI * 2);

            return (i ? 'L' : 'M') + i * 1.25 + ' ' + (45 - y * 28).toFixed(1);
        }).join(' ');
    });
}
