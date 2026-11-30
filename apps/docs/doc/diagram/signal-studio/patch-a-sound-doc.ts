import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';
import { DiagramExampleExport } from '@/doc/diagram/shared/diagram-example-export';
import { DOCUMENT } from '@angular/common';
import { afterNextRender, afterRenderEffect, untracked, ChangeDetectionStrategy, Component, computed, DestroyRef, ElementRef, inject, signal, viewChild, ViewEncapsulation } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { DiagramCommandButton, DiagramModule, DiagramRoot, createDiagramStore } from '@openng/optimus-ui/diagram';
import type { DiagramCommand } from '@openng/optimus-ui/types/diagram';
import { ButtonDirective } from '@openng/optimus-ui/button';
import { Select, SelectModule } from '@openng/optimus-ui/select';
import { SliderModule } from '@openng/optimus-ui/slider';
import { MODULES, NOTES, PRESETS, SOCKETS, WAVES, noteName, patchPlan, sequenceNotes, signalConnections, signalDocument, signalPolicy, type Socket } from '@/doc/diagram/signal-studio/fixture';
import { SignalAudio, SILENT_FRAME } from '@/doc/diagram/signal-studio/audio';
import { SignalFace } from '@/doc/diagram/signal-studio/signal-face';
import { SignalIcon } from '@/doc/diagram/signal-studio/signal-icon';
import { signalStyles } from '@/doc/diagram/signal-studio/styles';

interface Control {
    key: string;
    label: string;
    min: number;
    max: number;
    step: number;
    unit: string;
}
const CONTROLS: Record<string, Control[]> = {
    sequence: [{ key: 'tempo', label: 'Tempo', min: 60, max: 160, step: 1, unit: 'BPM' }],
    'osc-a': [
        { key: 'interval', label: 'Pitch interval', min: -12, max: 24, step: 1, unit: 'semitones' },
        { key: 'detune', label: 'Fine tune', min: -25, max: 25, step: 1, unit: 'cents' }
    ],
    'osc-b': [
        { key: 'interval', label: 'Pitch interval', min: -12, max: 24, step: 1, unit: 'semitones' },
        { key: 'detune', label: 'Fine tune', min: -25, max: 25, step: 1, unit: 'cents' }
    ],
    mixer: [{ key: 'blend', label: 'Voice B blend', min: 0, max: 100, step: 1, unit: '%' }],
    filter: [
        { key: 'cutoff', label: 'Cutoff', min: 120, max: 8000, step: 20, unit: 'Hz' },
        { key: 'resonance', label: 'Resonance', min: 0.1, max: 8, step: 0.1, unit: 'Q' }
    ],
    lfo: [
        { key: 'rate', label: 'Rate', min: 0.1, max: 8, step: 0.05, unit: 'Hz' },
        { key: 'depth', label: 'Depth', min: 0, max: 80, step: 1, unit: '%' }
    ],
    echo: [
        { key: 'time', label: 'Delay time', min: 80, max: 700, step: 10, unit: 'ms' },
        { key: 'wet', label: 'Echo mix', min: 0, max: 70, step: 1, unit: '%' },
        { key: 'feedback', label: 'Feedback', min: 0, max: 65, step: 1, unit: '%' }
    ],
    output: [{ key: 'volume', label: 'Master volume', min: 0, max: 100, step: 1, unit: '%' }]
};

function makeStore() {
    const result = createDiagramStore(signalDocument());

    if (result.ok === false) throw new Error(JSON.stringify(result.diagnostics));

    return result.value;
}

@Component({
    selector: 'diagram-signal-studio-patch-a-sound-doc',
    imports: [AppCode, AppDocSectionText, DiagramExampleExport, DiagramModule, DiagramCommandButton, FormsModule, ButtonDirective, SelectModule, SliderModule, SignalIcon, SignalFace],
    template: `
        <app-docsectiontext>
            <p>
                Signal Studio is a working instrument built on Diagram. Start an authored patch, change its notes and timbre, then reconnect the modules to hear a different signal path. The oscilloscope and the spectrum measure the audio the browser
                actually produces.
            </p>
        </app-docsectiontext>
        <div class="card p-0! overflow-hidden">
            <section
                #workspace
                class="signal-studio"
                [class.signal-expanded]="expanded()"
                [attr.role]="expanded() ? 'dialog' : 'region'"
                [attr.aria-modal]="expanded() ? true : null"
                aria-label="Signal Studio instrument"
                (keydown)="workspaceKey($event)"
            >
                <div class="signal-shell">
                    <p-diagram-root
                        #diagram="pDiagramRoot"
                        [store]="store"
                        pageId="studio"
                        [editingOptions]="{ constraints: policy }"
                        [connectionOptions]="connections"
                        [aidOptions]="{ grid: false, geometry: true, snap: false }"
                        [navigationOptions]="{ fitMaxZoom: 1 }"
                        [showDefaultDiagnostics]="false"
                    >
                        <diagram-example-export filename="signal-studio" />
                        <header class="signal-header">
                            <div>
                                <h3>Signal Studio</h3>
                                <p>Patch a sound. Make it yours.</p>
                            </div>
                            <div class="signal-header-actions">
                                <p-select ariaLabel="Sound preset" [options]="presets" optionLabel="label" optionValue="value" [ngModel]="preset()" (ngModelChange)="loadPreset($event)" [appendTo]="expanded() ? workspace : 'body'" />
                                <button pButton type="button" (click)="toggleAudio()" [disabled]="starting()" [attr.aria-label]="playing() ? 'Stop audio' : 'Start audio'">
                                    <signal-icon [name]="playing() ? 'stop' : 'play'" />{{ starting() ? 'Starting…' : playing() ? 'Stop' : 'Start audio' }}
                                </button>
                                <button
                                    #expandButton
                                    pButton
                                    type="button"
                                    severity="secondary"
                                    [text]="true"
                                    [attr.aria-label]="expanded() ? 'Close expanded studio' : 'Expand studio'"
                                    [attr.title]="expanded() ? 'Close expanded studio' : 'Expand studio'"
                                    (click)="toggleExpanded()"
                                >
                                    <signal-icon [name]="expanded() ? 'times' : 'expand'" />
                                </button>
                            </div>
                        </header>
                        <div class="signal-monitor">
                            <div class="signal-scope">
                                <div class="signal-scope-head">
                                    <strong>Oscilloscope</strong><span>{{ playing() ? (reduced() ? 'Snapshot · reduced motion' : 'Live output') : 'Audio is off' }}</span>
                                </div>
                                <svg viewBox="0 0 640 100" preserveAspectRatio="none" role="img" aria-label="Measured audio output waveform">
                                    <path d="M0 25 H640 M0 50 H640 M0 75 H640 M80 0 V100 M160 0 V100 M240 0 V100 M320 0 V100 M400 0 V100 M480 0 V100 M560 0 V100" class="signal-scope-grid" />
                                    <path [attr.d]="frame().wave" class="signal-wave" />
                                </svg>
                                <div class="signal-readout">
                                    <span>{{ playing() ? noteName(frame().midi) : '—' }}</span
                                    ><span>RMS {{ db(frame().rms) }} dBFS</span><span>Peak {{ db(frame().peak) }} dBFS</span><span>{{ edited() ? 'Edited patch' : presetName() }}</span>
                                </div>
                            </div>
                            <div class="signal-scope">
                                <div class="signal-scope-head"><strong>Spectrum</strong><span>Low → high</span></div>
                                <svg viewBox="0 0 256 100" preserveAspectRatio="none" role="img" aria-label="Measured audio frequency spectrum">
                                    @for (bin of spectrumBins; track bin) {
                                        @let bar = frame().spectrum[bin];
                                        <rect class="signal-spectrum" [attr.x]="$index * 8" [attr.y]="98 - bar" width="5" [attr.height]="bar + 1" rx="1" />
                                    }
                                </svg>
                                <div class="signal-readout">
                                    <span>{{ plan().links.length }} cables</span><span>2 voices · 8 steps</span>
                                </div>
                            </div>
                        </div>
                        <p class="signal-status" role="status" aria-live="polite" [attr.data-problem]="!!problem()">{{ problem() || notice() }}</p>
                        <div class="signal-workspace">
                            <div class="signal-bay" [class.signal-overview]="zoom() < 0.6" [style.--signal-zoom]="zoom()">
                                <div class="signal-navigation" role="group" aria-label="Patch bay navigation and history">
                                    <p-select ariaLabel="Tune module" [options]="modules" optionLabel="name" optionValue="id" [ngModel]="selectedId()" (ngModelChange)="inspect($event, true)" [appendTo]="expanded() ? workspace : 'body'" />
                                    <button pButton type="button" severity="secondary" [text]="true" pDiagramCommand="select" aria-label="Select or move modules" title="Select or move modules"><signal-icon name="arrow-up-left" /></button>
                                    <button pButton type="button" severity="secondary" [text]="true" pDiagramCommand="pan" aria-label="Pan patch bay" title="Pan patch bay"><signal-icon name="arrows-alt" /></button>
                                    <button pButton type="button" severity="secondary" [text]="true" pDiagramCommand="zoom-out" aria-label="Zoom out" title="Zoom out"><signal-icon name="search-minus" /></button>
                                    <button pButton type="button" severity="secondary" [text]="true" pDiagramCommand="zoom-in" aria-label="Zoom in" title="Zoom in"><signal-icon name="search-plus" /></button>
                                    <button pButton type="button" severity="secondary" [text]="true" pDiagramCommand="fit" aria-label="Fit all modules" title="Fit all modules"><signal-icon name="expand" /></button>
                                    <span class="signal-nav-divider"></span>
                                    <button pButton type="button" severity="secondary" [text]="true" [disabled]="!history().undo" (click)="travel('undo')" aria-label="Undo patch edit" title="Undo patch edit"><signal-icon name="undo" /></button>
                                    <button pButton type="button" severity="secondary" [text]="true" [disabled]="!history().redo" (click)="travel('redo')" aria-label="Redo patch edit" title="Redo patch edit"><signal-icon name="reply" /></button>
                                </div>
                                <div class="signal-viewport"><p-diagram-viewport label="Signal Studio patch bay" [autoFit]="true" [virtualization]="{ overviewZoom: 0 }" /></div>
                                <div class="signal-bay-key">
                                    <span><i class="signal-socket-dot"></i>Sound</span><span><i class="signal-socket-dot"></i>Notes</span><span><i class="signal-socket-dot"></i>Movement</span
                                    ><span>Select a module to patch · drag modules to arrange</span>
                                </div>
                            </div>
                            <aside class="signal-inspector" aria-label="Selected module controls">
                                <div class="signal-inspector-head">
                                    <h4>{{ selectedModule().name }}</h4>
                                    <button pButton type="button" severity="secondary" [text]="true" (click)="reveal()" aria-label="Find selected module" title="Find selected module"><signal-icon name="expand" /></button>
                                </div>
                                <p>{{ selectedModule().role }}</p>
                                @if (selectedId().startsWith('osc-')) {
                                    <div class="signal-control">
                                        <label class="signal-control-label" for="signal-waveform">Waveform</label
                                        ><p-select
                                            inputId="signal-waveform"
                                            ariaLabel="Oscillator waveform"
                                            [options]="waves"
                                            [ngModel]="data(selectedId())['wave']"
                                            (ngModelChange)="configure(selectedId(), 'wave', $event)"
                                            [appendTo]="expanded() ? workspace : 'body'"
                                        />
                                    </div>
                                }
                                @for (control of selectedControls(); track control.key) {
                                    <div class="signal-control">
                                        <div class="signal-control-label">
                                            <label [attr.id]="'signal-label-' + control.key">{{ control.label }}</label
                                            ><output>{{ displayValue(control.key) }} {{ control.unit }}</output>
                                        </div>
                                        <p-slider
                                            [ariaLabel]="selectedModule().name + ' ' + control.label"
                                            [min]="control.min"
                                            [max]="control.max"
                                            [step]="control.step"
                                            [ngModel]="numeric(control.key)"
                                            (ngModelChange)="preview(control.key, $event)"
                                            (onSlideEnd)="commitDraft()"
                                            (keyup)="sliderKey($event)"
                                            (focusout)="commitDraft()"
                                        />
                                    </div>
                                }
                                @if (inputs().length) {
                                    <div class="signal-cables">
                                        <h5>Input cables</h5>
                                        @for (socket of inputs(); track socket.id) {
                                            <label class="signal-cable-input"
                                                ><span>{{ socket.name }} · {{ typeLabel(socket.type) }}</span
                                                ><p-select
                                                    #inputChoice
                                                    [ariaLabel]="selectedModule().name + ' ' + socket.name + ' input'"
                                                    [options]="sources(socket)"
                                                    optionLabel="label"
                                                    optionValue="value"
                                                    [ngModel]="inputSource(socket.id)"
                                                    (onChange)="patchInput(socket.id, $event.value, inputChoice)"
                                                    [appendTo]="expanded() ? workspace : 'body'"
                                            /></label>
                                        }
                                    </div>
                                }
                                <p class="signal-inspector-hint">{{ selectedId() === 'sequence' ? 'Choose a step below to change its note or add a rest.' : 'Controls change the sound immediately. Each completed edit is one Undo step.' }}</p>
                            </aside>
                        </div>
                        <div class="signal-sequence">
                            <div class="signal-sequence-title">
                                Your phrase<span>{{ data('sequence')['tempo'] }} BPM · eighth notes</span>
                            </div>
                            <div class="signal-steps" role="group" aria-label="Sequence steps">
                                @for (step of sequenceSteps; track step) {
                                    @let note = notes()[step];
                                    <button
                                        pButton
                                        type="button"
                                        class="signal-step"
                                        [attr.aria-label]="'Edit step ' + ($index + 1) + ', ' + noteName(note)"
                                        [attr.aria-pressed]="selectedStep() === $index"
                                        [attr.data-playing]="playing() && !reduced() && frame().step === $index"
                                        (click)="selectedStep.set($index)"
                                    >
                                        <small>{{ $index + 1 }}</small
                                        >{{ noteName(note) }}
                                    </button>
                                }
                            </div>
                            <div class="signal-note-edit">
                                <label for="signal-note">Step {{ selectedStep() + 1 }}</label
                                ><p-select
                                    inputId="signal-note"
                                    ariaLabel="Selected step note"
                                    [options]="noteChoices"
                                    optionLabel="label"
                                    optionValue="value"
                                    [ngModel]="notes()[selectedStep()]"
                                    (ngModelChange)="setNote($event)"
                                    [appendTo]="expanded() ? workspace : 'body'"
                                /><span>{{ notes()[selectedStep()] === 0 ? 'A moment of silence.' : 'Change the note while the phrase plays.' }}</span>
                            </div>
                        </div>
                        <footer class="signal-footer">
                            <span>Sound stays on this device. No microphone.</span><button pButton type="button" severity="secondary" [text]="true" (click)="reset()"><signal-icon name="refresh" />Reset studio</button>
                        </footer>
                        <article *pDiagramNodeDef="'signal-module'; let node = node" class="signal-module" [attr.data-selected]="node.id === selectedId()">
                            <div class="signal-module-head">
                                <span class="signal-module-name">{{ module(node.id).name }}</span
                                ><span class="signal-module-code">{{ module(node.id).short }}</span>
                            </div>
                            <signal-face [id]="node.id" [data]="data(node.id)" [step]="reduced() ? -1 : frame().step" [level]="frame().rms" />
                            <div class="signal-module-readout">{{ moduleReadout(node.id) }}</div>
                            <div class="signal-module-footer">
                                <span class="signal-module-sockets">{{ socketNames(node.id) }}</span
                                ><button
                                    pButton
                                    type="button"
                                    severity="secondary"
                                    [text]="true"
                                    [attr.aria-label]="'Tune ' + module(node.id).name"
                                    [attr.title]="'Tune ' + module(node.id).name"
                                    (pointerdown)="$event.stopPropagation()"
                                    (keydown)="$event.stopPropagation()"
                                    (click)="inspect(node.id, false)"
                                >
                                    <signal-icon name="sliders-h" />
                                </button>
                            </div>
                        </article>
                    </p-diagram-root>
                </div>
            </section>
        </div>
        <app-code></app-code>
    `,
    styles: [signalStyles],
    changeDetection: ChangeDetectionStrategy.OnPush,
    encapsulation: ViewEncapsulation.None
})
export class SignalStudioPatchASoundDoc {
    readonly sequenceSteps = [0, 1, 2, 3, 4, 5, 6, 7];
    readonly spectrumBins = Array.from({ length: 32 }, (_, bin) => bin);
    readonly root = viewChild(DiagramRoot);
    readonly workspace = viewChild<ElementRef<HTMLElement>>('workspace');
    readonly expandButton = viewChild<ElementRef<HTMLButtonElement>>('expandButton');
    readonly store = makeStore();
    readonly revision = signal(0);
    readonly modules = [...MODULES];
    readonly presets = PRESETS;
    readonly waves = WAVES;
    readonly noteChoices = [{ label: 'Rest', value: 0 }, ...NOTES];
    readonly policy = signalPolicy;
    readonly connections = signalConnections;
    readonly noteName = noteName;
    readonly saved = computed(() => {
        this.revision();

        return this.store.getSnapshot();
    });
    readonly plan = computed(() => patchPlan(this.saved()));
    readonly history = computed(() => {
        this.revision();

        return { undo: this.store.canUndo, redo: this.store.canRedo };
    });
    readonly audio = new SignalAudio();
    readonly frame = signal(SILENT_FRAME);
    readonly playing = signal(false);
    readonly starting = signal(false);
    readonly reduced = signal(false);
    readonly expanded = signal(false);
    readonly preset = signal('glass');
    readonly edited = signal(false);
    readonly notice = signal('Start audio, then tune the filter or try a different patch.');
    readonly rejection = signal('');
    readonly selectedStep = signal(0);
    readonly zoom = computed(() => Math.max(0.25, Math.min(1, this.root()?.interaction().viewport.zoom ?? 1)));
    readonly fallbackId = signal('filter');
    readonly draft = signal<{ id: string; key: string; value: number } | null>(null);
    readonly selectedId = computed(() => {
        const id = this.root()?.interaction().selectedIds[0];

        return MODULES.some((m) => m.id === id) ? id! : this.fallbackId();
    });
    readonly selectedModule = computed(() => this.module(this.selectedId()));
    readonly selectedControls = computed(() => CONTROLS[this.selectedId()] ?? []);
    readonly inputs = computed(() => SOCKETS[this.selectedId()].filter((s) => s.direction === 'input'));
    readonly notes = computed(() => sequenceNotes(this.plan()));
    readonly presetName = computed(() => PRESETS.find((p) => p.value === this.preset())?.label ?? 'Custom patch');
    readonly problem = computed(() => {
        const root = this.root();

        root?.interaction();
        const connection = root?.session().connections.getSnapshot();
        const pointer = connection?.status === 'rejected' && connection.request?.revision === this.store.revision ? 'Cable rejected. Match the socket type, use one cable per input, and keep the patch free of loops.' : '';

        return this.rejection() || pointer || this.plan().diagnostics[0] || (!this.plan().outputConnected ? 'Output is disconnected. Choose a sound source in Output’s input cable control.' : '');
    });
    private readonly browserDocument = inject(DOCUMENT);
    private animation = 0;
    private sampleAt = 0;
    private snapshotPending = true;
    private snapshotAt = 0;
    private destroyed = false;
    private edits = 0;
    private startEpoch = 0;
    moduleTitle(id: string): string {
        return this.zoom() < 0.6 ? ({ sequence: 'Sequencer', 'osc-a': 'Voice A', 'osc-b': 'Voice B', mixer: 'Mixer', filter: 'Filter', lfo: 'Modulator', echo: 'Echo', output: 'Output' } as Record<string, string>)[id] : this.module(id).name;
    }
    module(id: string) {
        return MODULES.find((m) => m.id === id) ?? MODULES[0];
    }
    data(id: string): Record<string, unknown> {
        const current = this.saved().nodes.find((n) => n.id === id)?.data ?? {};
        const draft = this.draft();

        return draft?.id === id ? { ...current, [draft.key]: draft.value } : current;
    }
    numeric(key: string): number {
        return Number(this.data(this.selectedId())[key] ?? 0);
    }
    displayValue(key: string): string {
        return this.numeric(key).toLocaleString(undefined, { maximumFractionDigits: 2 });
    }
    typeLabel(type: string): string {
        return type === 'audio' ? 'sound' : type === 'pitch' ? 'notes' : 'movement';
    }
    socketNames(id: string): string {
        return SOCKETS[id].map((s) => s.name).join(' · ');
    }
    moduleReadout(id: string): string {
        const d = this.data(id);

        if (id === 'sequence') return d['tempo'] + ' BPM · 8 steps';

        if (id.startsWith('osc-')) return String(d['wave']) + ' · ' + (Number(d['interval']) >= 0 ? '+' : '') + d['interval'] + ' st';

        if (id === 'mixer') return 100 - Number(d['blend']) + '% A / ' + d['blend'] + '% B';

        if (id === 'filter') return d['cutoff'] + ' Hz · Q ' + d['resonance'];

        if (id === 'lfo') return d['rate'] + ' Hz · ' + d['depth'] + '% depth';

        if (id === 'echo') return d['time'] + ' ms · ' + d['wet'] + '% wet';

        return this.playing() ? 'Listening · ' + d['volume'] + '% volume' : 'Ready · ' + d['volume'] + '% volume';
    }
    db(value: number): string {
        return value > 0.00001 ? (20 * Math.log10(value)).toFixed(1) : '−∞';
    }
    sources(socket: Socket) {
        return [
            { label: 'Disconnected', value: '' },
            ...MODULES.filter((m) => m.id !== this.selectedId()).flatMap((m) => SOCKETS[m.id].filter((s) => s.type === socket.type && s.direction === 'output').map((s) => ({ label: m.name + ' · ' + s.name, value: m.id + ':' + m.id + '-' + s.id })))
        ];
    }
    inputSource(port: string): string {
        const link = this.plan().links.find((l) => l.to === this.selectedId() && l.input === port);

        return link ? link.from + ':' + link.from + '-' + link.out : '';
    }
    patchInput(port: string, value: string, choice: Select): void {
        this.commitDraft();
        const root = this.root();

        if (!root) return;

        const edge = this.saved().connectors.find((e) => e.target.kind === 'node' && e.target.nodeId === this.selectedId() && e.target.portId === this.selectedId() + '-' + port);

        if (!value) {
            if (edge) this.commit([{ kind: 'remove', collection: 'connectors', id: edge.id }]);

            return;
        }

        const [nodeId, portId] = value.split(':'),
            source = { kind: 'node' as const, nodeId, portId },
            editor = root.session().connections;
        const result = edge
            ? editor.execute({ kind: 'reconnect', id: edge.id, end: 'source', endpoint: source })
            : editor.execute({ kind: 'create', connector: editor.create(source, { kind: 'node', nodeId: this.selectedId(), portId: this.selectedId() + '-' + port }, 'bezier') });

        this.rejection.set(result.status === 'rejected' ? 'This cable would create a loop or an incompatible connection. The previous patch is unchanged.' : '');
        if (result.status === 'rejected') choice.writeValue(this.inputSource(port));

        this.requestSnapshot();
    }
    configure(id: string, key: string, value: string | number | number[]): void {
        this.commit([{ kind: 'update', collection: 'nodes', id, changes: { data: { ...JSON.parse(JSON.stringify(this.saved().nodes.find((n) => n.id === id)?.data ?? {})), [key]: value } } }]);
    }
    preview(key: string, value: number): void {
        this.draft.set({ id: this.selectedId(), key, value });
        this.audio.apply({ ...this.plan(), data: { ...this.plan().data, [this.selectedId()]: this.data(this.selectedId()) } });
        this.requestSnapshot();
    }
    commitDraft(): void {
        const draft = this.draft();

        if (!draft) return;

        this.draft.set(null);
        if (this.saved().nodes.find((n) => n.id === draft.id)?.data?.[draft.key] !== draft.value) this.configure(draft.id, draft.key, draft.value);
    }
    sliderKey(event: KeyboardEvent): void {
        if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Home', 'End', 'PageUp', 'PageDown'].includes(event.key)) this.commitDraft();
    }
    travel(kind: 'undo' | 'redo'): void {
        this.commitDraft();
        this.root()?.session().connections.cancel();

        this.store[kind]('signal-history-' + ++this.edits);
    }
    private commit(commands: DiagramCommand[]): void {
        const result = this.store.transact({ id: 'signal-edit-' + ++this.edits, origin: { kind: 'user' }, commands });

        this.rejection.set(result.status === 'rejected' ? 'The edit could not be applied. Your previous patch is unchanged.' : '');
    }
    setNote(note: number): void {
        const notes = [...this.notes()];

        notes[this.selectedStep()] = note;
        this.configure('sequence', 'notes', notes);
    }
    inspect(id: string, find: boolean): void {
        this.commitDraft();
        this.fallbackId.set(id);
        this.root()?.session().select([id]);
        this.root()?.session().focus(id);
        if (find) this.reveal();
    }
    reveal(): void {
        const root = this.root();

        if (!root) return;

        if (root.interaction().viewport.zoom < 0.75) root.session().zoomAt(0.85);

        root.session().reveal(this.selectedId());
    }
    loadPreset(value: string, geometry = false): void {
        if (!PRESETS.some((p) => p.value === value)) return;

        this.stopAudio();
        this.draft.set(null);
        this.root()?.session().connections.cancel();
        const fixture = signalDocument(value);

        this.commit([
            ...this.saved().connectors.map((e): DiagramCommand => ({ kind: 'remove', collection: 'connectors', id: e.id })),
            ...fixture.nodes.map((n): DiagramCommand => ({ kind: 'update', collection: 'nodes', id: n.id, changes: { data: n.data, ...(geometry ? { bounds: n.bounds } : {}) } })),
            ...fixture.connectors.map((e): DiagramCommand => ({ kind: 'add', collection: 'connectors', record: e }))
        ]);
        this.preset.set(value);
        this.edited.set(false);
        this.notice.set((PRESETS.find((p) => p.value === value)?.note ?? '') + ' Start audio to listen.');
    }
    reset(): void {
        this.loadPreset('glass', true);
        this.selectedStep.set(0);
        this.notice.set('Studio reset. Undo restores your previous patch.');
    }
    async toggleAudio(): Promise<void> {
        if (this.playing()) {
            this.stopAudio();
            this.notice.set('Audio stopped. Your patch is ready when you are.');

            return;
        }

        this.commitDraft();
        const epoch = ++this.startEpoch;

        this.starting.set(true);
        this.rejection.set('');

        try {
            const started = await this.audio.start(this.plan());

            if (this.destroyed || epoch !== this.startEpoch || !started) return;

            this.playing.set(true);
            this.requestSnapshot();
            this.notice.set('Playing. Try the cutoff control, change a note, or repatch a cable.');
            this.paint(0);
        } catch {
            if (!this.destroyed && epoch === this.startEpoch) this.rejection.set('Audio could not start. Check browser audio permission, then choose Start audio again.');
        } finally {
            if (!this.destroyed && epoch === this.startEpoch) this.starting.set(false);
        }
    }
    stopAudio(): void {
        ++this.startEpoch;
        this.audio.stop();
        this.playing.set(false);
        this.starting.set(false);
        if (this.animation) cancelAnimationFrame(this.animation);

        this.animation = 0;
        this.frame.set(SILENT_FRAME);
    }
    private requestSnapshot(): void {
        this.snapshotPending = true;
        this.snapshotAt = performance.now() + 160;
    }
    private paint = (time: number): void => {
        if (!this.playing() || this.destroyed) return;

        if (time - this.sampleAt >= 50) {
            this.sampleAt = time;
            const sample = this.audio.sample();

            if (!this.reduced() || (this.snapshotPending && time >= this.snapshotAt)) {
                this.frame.set(sample);
                this.snapshotPending = false;
            }
        }

        this.animation = requestAnimationFrame(this.paint);
    };
    toggleExpanded(): void {
        this.expanded.update((v) => !v);
        this.expandButton()?.nativeElement.focus();
    }
    workspaceKey(event: KeyboardEvent): void {
        if (!this.expanded()) return;

        if (event.key === 'Escape' && !event.defaultPrevented) {
            this.expanded.set(false);
            this.expandButton()?.nativeElement.focus();
            event.preventDefault();

            return;
        }

        if (event.key !== 'Tab') return;

        const elements = [...(this.workspace()?.nativeElement.querySelectorAll<HTMLElement>('button:not(:disabled),[tabindex="0"],input:not(:disabled)') ?? [])].filter((e) => e.getClientRects().length);
        const first = elements[0],
            last = elements.at(-1),
            active = this.browserDocument.activeElement;

        if (event.shiftKey && active === first) {
            last?.focus();
            event.preventDefault();
        } else if (!event.shiftKey && active === last) {
            first?.focus();
            event.preventDefault();
        }
    }
    constructor() {
        const unsubscribe = this.store.subscribeCommits((commit) => {
            this.revision.set(commit.revision);
            this.draft.set(null);
            this.edited.set(true);
            this.audio.apply(patchPlan(this.store.getSnapshot()));
            this.requestSnapshot();
        });
        let lastSize = '';

        afterRenderEffect(() => {
            const root = this.root();
            const size = root?.interaction().size;
            const expanded = this.expanded();

            if (!root || !size?.width || !size.height) return;

            const key = size.width + ':' + size.height + ':' + expanded;

            if (key === lastSize) return;

            lastSize = key;
            untracked(() => {
                if (size.width < 460) {
                    root.session().zoomAt(0.8);
                    root.session().reveal(this.selectedId());
                } else root.session().fit();
            });
        });

        const host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;

        const historyKey = (event: KeyboardEvent) => {
            if (!(event.ctrlKey || event.metaKey) || event.altKey || event.composedPath().some((el) => el instanceof HTMLElement && (el.matches('input,textarea,select') || el.isContentEditable))) return;

            const key = event.key.toLowerCase();

            if (key !== 'z' && key !== 'y') return;

            event.preventDefault();
            event.stopPropagation();
            this.travel(key === 'y' || event.shiftKey ? 'redo' : 'undo');
        };

        let cleanup = () => {};

        afterNextRender(() => {
            host.addEventListener('keydown', historyKey, true);
            const media = matchMedia('(prefers-reduced-motion: reduce)');

            this.reduced.set(media.matches);

            const change = () => {
                    this.reduced.set(media.matches);
                    this.requestSnapshot();
                },
                hidden = () => {
                    if (this.browserDocument.hidden) {
                        this.stopAudio();
                        this.notice.set('Audio paused while this page was hidden. Start audio to listen again.');
                    }
                };

            media.addEventListener('change', change);
            this.browserDocument.addEventListener('visibilitychange', hidden);

            cleanup = () => {
                host.removeEventListener('keydown', historyKey, true);
                media.removeEventListener('change', change);
                this.browserDocument.removeEventListener('visibilitychange', hidden);
            };
        });
        inject(DestroyRef).onDestroy(() => {
            this.destroyed = true;
            this.stopAudio();
            cleanup();
            unsubscribe();
            this.store.dispose();
        });
    }
}
