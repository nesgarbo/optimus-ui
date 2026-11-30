import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';
import { DiagramExampleExport } from '@/doc/diagram/shared/diagram-example-export';
import { ChangeDetectionStrategy, Component, DestroyRef, ViewEncapsulation, afterRenderEffect, computed, inject, signal, untracked, viewChild } from '@angular/core';
import { DiagramCommandButton, DiagramModule, DiagramRoot, createDiagramStore } from '@openng/optimus-ui/diagram';
import { ButtonDirective } from '@openng/optimus-ui/button';
import { InputText } from '@openng/optimus-ui/inputtext';
import { BeamCompletion, BeamPlayback, type CompletionState } from '@/doc/diagram/laser-lab/playback';
import { LEVELS, levelDocument, levelPolicy } from '@/doc/diagram/laser-lab/levels';
import { beamPath, sceneOptics, traceBeam } from '@/doc/diagram/laser-lab/solver';

@Component({
    selector: 'diagram-laser-lab-turn-mirror-doc',
    imports: [AppCode, AppDocSectionText, DiagramExampleExport, DiagramModule, DiagramCommandButton, ButtonDirective, InputText],
    template: `
        <app-docsectiontext>
            <p>
                Laser Lab is an interactive reflection demonstration. Guide the beam from the emitter through every numbered checkpoint and into the receiver. Three original optical benches add a second reflection, a blocker and then a four-mirror
                route with a possible loop. Every mirror is a real Diagram node that you rotate with the corner affordance, with the buttons or with an exact angle.
            </p>
        </app-docsectiontext>
        <div class="card p-0! overflow-hidden">
            <section class="laser-lab">
                @for (current of instances(); track current.generation) {
                    <p-diagram-root #diagram="pDiagramRoot" [store]="current.store" pageId="bench" [editingOptions]="policy()" [navigationOptions]="{ fitMaxZoom: 1 }" (commit)="snapshot.set(current.store.getSnapshot())">
                        <diagram-example-export filename="laser-lab" />
                        <header class="lab-header">
                            <div>
                                <h3>Laser Lab</h3>
                                <p>{{ level().goal }}</p>
                            </div>
                            <div class="lab-playback" role="group" aria-label="Beam playback">
                                <button pButton type="button" (click)="fire()"><i class="pi pi-bolt diagram-demo-icon" aria-hidden="true"></i> Fire beam</button>
                                <button pButton type="button" severity="secondary" [outlined]="true" (click)="step()" [disabled]="complete()">Step</button>
                                @if (run().playing) {
                                    <button pButton type="button" severity="secondary" [text]="true" (click)="playback.pause()">Pause</button>
                                } @else if (run().fired && !complete()) {
                                    <button pButton type="button" severity="secondary" [text]="true" (click)="playback.resume()">Resume</button>
                                }
                            </div>
                        </header>
                        <nav class="lab-levels" aria-label="Puzzle levels">
                            @for (item of levels; track item.name; let i = $index) {
                                <button pButton type="button" severity="secondary" [text]="true" [attr.aria-current]="index() === i ? 'step' : null" (click)="changeLevel(i)">
                                    <span>{{ i + 1 }}</span> {{ item.name }}
                                </button>
                            }
                        </nav>
                        <div class="lab-result" [attr.data-complete]="levelCompleted()">
                            <div class="lab-feedback">
                                <strong>
                                    @if (levelCompleted()) {
                                        <i class="pi pi-check-circle diagram-demo-icon" aria-hidden="true"></i>
                                    }
                                    {{ status().title }}</strong
                                >
                                <p>{{ message() || status().detail }}</p>
                            </div>
                            @if (levelCompleted() && !allLevelsComplete()) {
                                <button pButton type="button" (click)="changeLevel(nextLevel())">Next level <i class="pi pi-arrow-right diagram-demo-icon" aria-hidden="true"></i></button>
                            } @else if (levelCompleted()) {
                                <button pButton type="button" (click)="replayLab()">Replay lab <i class="pi pi-replay diagram-demo-icon" aria-hidden="true"></i></button>
                            }
                            <span class="lab-sr" role="status" aria-live="polite" aria-atomic="true">
                                @if (completionState().active) {
                                    @for (cue of [completionCue()]; track cue) {
                                        <span>{{ allLevelsComplete() ? 'All levels complete' : 'Level complete' }}. Every gate passed.</span>
                                    }
                                }
                            </span>
                        </div>
                        <div class="lab-canvas">
                            <p-diagram-viewport label="Laser Lab optical bench" [autoFit]="true" [virtualization]="{ overviewZoom: 0 }">
                                @if (run().fired) {
                                    <svg class="lab-beam" aria-hidden="true">
                                        <path [attr.d]="path()" class="beam-under" />
                                        <path [attr.d]="path()" class="beam-line" />
                                    </svg>
                                    @if (run().playing && !reducedMotion()) {
                                        @for (cycle of [shot() + ':' + run().visible]; track cycle) {
                                            <span class="beam-dot" [style.offset-path]="travelPath()" aria-hidden="true"></span>
                                        }
                                    }
                                }
                            </p-diagram-viewport>
                            <div class="lab-tools" role="group" aria-label="Canvas tools">
                                <button pButton type="button" [text]="true" severity="secondary" [attr.aria-pressed]="diagram.interaction().activeTool === 'select'" pDiagramCommand="select" aria-label="Select mirrors" title="Select mirrors">
                                    <i class="pi pi-arrow-up-left diagram-demo-icon" aria-hidden="true"></i>
                                </button>
                                <button pButton type="button" [text]="true" severity="secondary" [attr.aria-pressed]="diagram.interaction().activeTool === 'pan'" pDiagramCommand="pan" aria-label="Pan canvas" title="Pan canvas">
                                    <i class="pi pi-arrows-alt diagram-demo-icon" aria-hidden="true"></i>
                                </button>
                                <button pButton type="button" [text]="true" severity="secondary" pDiagramCommand="zoom-out" aria-label="Zoom out" title="Zoom out"><i class="pi pi-minus diagram-demo-icon" aria-hidden="true"></i></button>
                                <button pButton type="button" [text]="true" severity="secondary" pDiagramCommand="zoom-in" aria-label="Zoom in" title="Zoom in"><i class="pi pi-plus diagram-demo-icon" aria-hidden="true"></i></button>
                                <button pButton type="button" [text]="true" severity="secondary" pDiagramCommand="fit" aria-label="Fit bench" title="Fit bench"><i class="pi pi-expand diagram-demo-icon" aria-hidden="true"></i></button>
                                <button pButton type="button" [text]="true" severity="secondary" pDiagramCommand="undo" aria-label="Undo" title="Undo"><i class="pi pi-undo diagram-demo-icon" aria-hidden="true"></i></button>
                                <button pButton type="button" [text]="true" severity="secondary" pDiagramCommand="redo" aria-label="Redo" title="Redo"><i class="pi pi-refresh diagram-demo-icon" aria-hidden="true"></i></button>
                            </div>
                        </div>
                        <svg *pDiagramNodeDef="'bench'" class="bench-art" viewBox="0 0 800 440" aria-hidden="true"><rect x="1" y="1" width="798" height="438" rx="16" /></svg>
                        <svg *pDiagramNodeDef="'mirror'; let node = node" class="mirror-art" viewBox="0 0 104 104" aria-hidden="true">
                            <circle cx="52" cy="52" r="38" class="mirror-guide" />
                            <path d="M10 52 H94" class="mirror-edge" />
                            <path d="M10 57 H94" class="mirror-back" />
                            <circle cx="52" cy="52" r="8" class="mirror-pivot" />
                            <text x="52" y="32" text-anchor="middle" [attr.transform]="'rotate(' + -node.rotation + ' 52 52)'">{{ node.id }}</text>
                        </svg>
                        <svg *pDiagramNodeDef="'emitter'" class="emitter-art" viewBox="0 0 64 64" aria-hidden="true">
                            <rect x="6" y="10" width="42" height="44" rx="12" />
                            <path d="M48 23 L60 32 L48 41Z" />
                            <circle cx="28" cy="32" r="9" />
                            <path d="M24 32H32" />
                        </svg>
                        <svg *pDiagramNodeDef="'receiver'" class="receiver-art" viewBox="0 0 60 60" aria-hidden="true">
                            <circle cx="30" cy="30" r="24" />
                            <circle cx="30" cy="30" r="15" />
                            @if (completionCue() > 0) {
                                @for (cue of [completionCue()]; track cue) {
                                    <circle class="receiver-pulse" cx="30" cy="30" r="24" [style.visibility]="levelCompleted() ? 'visible' : 'hidden'" />
                                }
                            }
                            @if (levelCompleted()) {
                                <path class="receiver-check" d="M21 30L27 36L40 23" />
                            } @else {
                                <path d="M30 21V39M21 30H39" />
                            }
                        </svg>
                        <svg *pDiagramNodeDef="'checkpoint'; let node = node" class="checkpoint-art" viewBox="0 0 48 48" aria-hidden="true">
                            <circle cx="24" cy="24" r="18" />
                            <text x="24" y="28" text-anchor="middle">{{ node.id }}</text>
                        </svg>
                        <div *pDiagramNodeDef="'obstacle'" class="obstacle-art"><i class="pi pi-ban diagram-demo-icon" aria-hidden="true"></i><span>Blocker</span></div>
                        <div class="lab-control-heading">
                            <button pButton type="button" severity="secondary" [text]="true" (click)="controlsOpen.set(!controlsOpen())" [attr.aria-expanded]="controlsOpen()" aria-controls="laser-mirror-controls">
                                @if (controlsOpen()) {
                                    <i class="pi pi-chevron-down diagram-demo-icon" aria-hidden="true"></i>
                                } @else {
                                    <i class="pi pi-chevron-right diagram-demo-icon" aria-hidden="true"></i>
                                }
                                Mirror controls
                            </button>
                            <div>
                                <button pButton type="button" severity="secondary" [text]="true" (click)="hintOpen.set(!hintOpen())" [attr.aria-expanded]="hintOpen()">Hint</button
                                ><button pButton type="button" severity="secondary" [text]="true" (click)="changeLevel(index(), true)">Restart</button>
                            </div>
                        </div>
                        @if (controlsOpen()) {
                            <div class="lab-rotation" id="laser-mirror-controls" role="group" aria-label="Mirror rotation">
                                <div class="lab-mirror-choice">
                                    <span>Mirror</span>
                                    @for (mirror of mirrors(); track mirror.id) {
                                        <button pButton type="button" severity="secondary" [outlined]="true" [attr.aria-pressed]="selected()?.id === mirror.id" [attr.aria-label]="'Select mirror ' + mirror.id" (click)="select(mirror.id)">
                                            {{ mirror.id }}
                                        </button>
                                    }
                                </div>
                                <form class="lab-angle-tools" (submit)="$event.preventDefault(); applyAngle()">
                                    <button pButton type="button" severity="secondary" [outlined]="true" [disabled]="!selected()" (click)="rotate(-15)" aria-label="Rotate mirror counterclockwise 15 degrees">
                                        <i class="pi pi-replay diagram-demo-icon" aria-hidden="true"></i> −15°
                                    </button>
                                    <label for="laser-mirror-angle">Angle °<input pInputText id="laser-mirror-angle" type="number" step="any" [disabled]="!selected()" [value]="draftAngle()" (input)="updateAngle($event)" /></label>
                                    <button pButton type="submit" severity="secondary" [outlined]="true" [disabled]="!selected()">Apply angle</button>
                                    <button pButton type="button" severity="secondary" [outlined]="true" [disabled]="!selected()" (click)="rotate(15)" aria-label="Rotate mirror clockwise 15 degrees">
                                        <i class="pi pi-refresh diagram-demo-icon" aria-hidden="true"></i> +15°
                                    </button>
                                </form>
                                <p class="lab-guidance">Drag the corner handle. Hold Shift to snap by 15°.</p>
                            </div>
                        }
                        @if (hintOpen()) {
                            <p class="lab-hint">{{ level().hint }}</p>
                        }
                        <footer [attr.data-outcome]="complete() ? result()?.outcome : 'ready'">
                            <p class="lab-run-status">{{ playbackStatus() }}</p>
                            <ol aria-label="Checkpoint progress">
                                @for (gate of gates(); track gate.id) {
                                    <li [class.passed]="passed(gate.id)">
                                        @if (passed(gate.id)) {
                                            <i class="pi pi-check-circle diagram-demo-icon" aria-hidden="true"></i>
                                        } @else {
                                            <i class="pi pi-circle diagram-demo-icon" aria-hidden="true"></i>
                                        }
                                        Gate {{ gate.id }}<span class="lab-sr">{{ passed(gate.id) ? ' passed' : ' not reached' }}</span>
                                    </li>
                                }
                            </ol>
                        </footer>
                    </p-diagram-root>
                }
            </section>
        </div>
        <app-code></app-code>
        <app-docsectiontext>
            <ol class="list-decimal pl-6 grid gap-2">
                <li>Choose <b>Fire beam</b> or <b>Step</b> to activate the beam. It stays inactive until you do.</li>
                <li>Select <b>A</b> in the mirror controls, or select its pivot on the bench.</li>
                <li>Use <b>−15°</b>, <b>+15°</b> or type a value in the angle field and choose <b>Apply angle</b>. You can also drag the corner rotation affordance; hold Shift to snap the gesture by 15°.</li>
                <li>
                    Follow the live result above the bench and the checkpoints below it. Mirror changes, Undo and Redo update an activated beam at once. Fire replays the route, and Pause, Step and Resume control that replay. A solved route stays
                    visible during the replay.
                </li>
                <li>
                    When the active route passes every gate and reaches the receiver, <b>Level complete</b> appears at once. There is no second Fire or confirmation step. Choose <b>Next level</b> when you are ready. After all three levels the page
                    shows <b>All levels complete</b> and <b>Replay lab</b>, and the solved board stays visible.
                </li>
                <li>Restart restores the current level, and choosing another level starts a fresh puzzle.</li>
            </ol>
            <p>
                Mirror positions and sizes stay fixed and every other object is locked. Select, pan, zoom and fit stay available. On a narrow screen Fit shows the bench and the named mirror selection can reveal the active mirror at a readable scale.
            </p>
        </app-docsectiontext>
    `,
    styles: [
        `
            .laser-lab .diagram-demo-icon {
                width: 1em;
                height: 1em;
                flex-shrink: 0;
                display: inline-block;
                vertical-align: middle;
            }
        `,
        `
            .laser-lab {
                --p-diagram-node-border-radius: 0px;
                border-radius: inherit;
                overflow: hidden;
                --lab-surface: var(--p-content-background);
                --lab-canvas: light-dark(var(--p-surface-50), var(--p-surface-950));
                --lab-line: var(--p-content-border-color);
                --lab-ink: var(--p-text-color);
                --lab-muted: var(--p-text-muted-color);
                --lab-accent: var(--p-primary-color);
                --lab-beam: light-dark(var(--p-primary-700), var(--p-primary-300));
                --lab-tint: color-mix(in srgb, var(--lab-accent) 10%, var(--lab-surface));
                --p-diagram-color: var(--lab-ink);
                --p-diagram-selection: var(--lab-accent);
                color: var(--lab-ink);
                background: var(--lab-surface);
                font-size: 13px;
                line-height: 1.5;
                min-width: 0;
                isolation: isolate;
            }
            .laser-lab * {
                box-sizing: border-box;
            }
            .laser-lab :focus-visible {
                outline: 2px solid var(--lab-accent);
                outline-offset: 3px;
            }
            .laser-lab ::selection {
                background: var(--lab-tint);
            }
            .laser-lab h3,
            .laser-lab p {
                margin: 0;
            }
            .laser-lab h3 {
                font-size: 22px;
                font-weight: 650;
                letter-spacing: -0.025em;
            }
            .laser-lab .lab-header {
                display: flex;
                align-items: center;
                justify-content: space-between;
                gap: 16px;
                padding: 20px;
                flex-wrap: wrap;
                background: var(--lab-canvas);
            }
            .laser-lab .lab-header p {
                color: var(--lab-muted);
                margin-top: 4px;
            }
            .laser-lab .lab-canvas {
                height: 520px;
                position: relative;
                background: var(--lab-canvas);
            }
            .laser-lab p-diagram-viewport {
                height: calc(100% - 64px);
                background: var(--lab-canvas);
            }
            .laser-lab .lab-tools {
                display: flex;
                gap: 2px;
                padding: 6px;
                position: absolute;
                bottom: 12px;
                left: 16px;
                border: 1px solid var(--lab-line);
                border-radius: 12px;
                background: var(--lab-surface);
            }
            .laser-lab .p-button:not(p-diagram-node *) {
                min-block-size: calc(1.5 * var(--p-button-font-size, 1rem) + 2 * var(--p-button-padding-y, 0.5rem) + 2px);
            }
            .laser-lab .p-diagram-node > .p-diagram-node-shape {
                opacity: 0;
            }
            .laser-lab .p-diagram-node-content {
                overflow: visible;
            }
            .laser-lab .p-diagram-node[data-selected='true'] {
                outline: 2px solid var(--lab-accent);
                outline-offset: 3px;
            }
            .laser-lab .bench-art,
            .laser-lab .mirror-art,
            .laser-lab .emitter-art,
            .laser-lab .receiver-art,
            .laser-lab .checkpoint-art {
                width: 100%;
                height: 100%;
                overflow: visible;
                fill: var(--lab-surface);
                stroke: var(--lab-ink);
                stroke-width: 2;
            }
            .laser-lab .bench-art {
                stroke: var(--lab-line);
                fill: var(--lab-surface);
            }
            .laser-lab .mirror-guide {
                fill: none;
                stroke: var(--lab-line);
                stroke-dasharray: 3 5;
            }
            .laser-lab .mirror-edge {
                stroke: var(--lab-ink);
                stroke-width: 5;
                stroke-linecap: round;
            }
            .laser-lab .mirror-back {
                stroke: var(--lab-accent);
                stroke-width: 2;
            }
            .laser-lab .mirror-pivot {
                fill: var(--lab-surface);
                stroke: var(--lab-accent);
            }
            .laser-lab text {
                stroke: none;
                fill: var(--lab-ink);
                font-size: 14px;
                font-weight: 650;
            }
            .laser-lab .emitter-art {
                fill: var(--lab-tint);
                stroke: var(--lab-beam);
            }
            .laser-lab .receiver-art {
                stroke: var(--lab-beam);
            }
            .laser-lab .receiver-check {
                fill: none;
                stroke-width: 3;
                stroke-linecap: round;
                stroke-linejoin: round;
            }
            .laser-lab .receiver-pulse {
                fill: none;
                transform-origin: 30px 30px;
                animation: lab-complete 650ms cubic-bezier(0.16, 1, 0.3, 1) both;
            }
            @keyframes lab-complete {
                from {
                    transform: scale(1);
                    opacity: 0.7;
                }
                to {
                    transform: scale(1.65);
                    opacity: 0;
                }
            }
            .laser-lab .checkpoint-art {
                stroke: var(--lab-muted);
                stroke-dasharray: 4 3;
                fill: var(--lab-surface);
            }
            .laser-lab .obstacle-art {
                height: 100%;
                display: grid;
                place-content: center;
                gap: 5px;
                text-align: center;
                background: var(--lab-canvas);
                border: 2px solid var(--lab-muted);
                border-radius: 12px;
            }
            .laser-lab .lab-beam {
                position: absolute;
                inset: 0;
                width: 100%;
                height: 100%;
                overflow: visible;
                pointer-events: none;
            }
            .laser-lab .lab-beam path {
                fill: none;
                stroke: var(--lab-beam);
                stroke-linecap: round;
            }
            .laser-lab .beam-under {
                stroke-width: 9;
                opacity: 0.12;
            }
            .laser-lab .beam-line {
                stroke-width: 3;
            }
            .laser-lab .lab-rotation {
                display: flex;
                flex-wrap: wrap;
                align-items: center;
                gap: 8px;
                padding: 16px;
                border-top: 1px solid var(--lab-line);
            }
            .laser-lab .lab-rotation [aria-pressed='true'] {
                background: var(--lab-tint);
            }
            .laser-lab footer {
                padding: 12px 16px;
                border-top: 1px solid var(--lab-line);
            }
            .laser-lab .lab-levels {
                display: flex;
                flex-wrap: wrap;
                gap: 4px;
                padding: 8px 12px;
                border-bottom: 1px solid var(--lab-line);
            }
            .laser-lab .lab-levels button {
                gap: 8px;
            }
            .laser-lab .lab-levels [aria-current='step'],
            .laser-lab .lab-tools [aria-pressed='true'] {
                background: var(--lab-tint);
                color: var(--lab-ink);
            }
            .laser-lab .lab-levels span {
                font-variant-numeric: tabular-nums;
                font-weight: 650;
            }
            .laser-lab .lab-playback,
            .laser-lab .lab-control-heading,
            .laser-lab .lab-mirror-choice,
            .laser-lab .lab-angle-tools {
                display: flex;
                align-items: center;
                gap: 8px;
                flex-wrap: wrap;
            }
            .laser-lab .lab-control-heading {
                justify-content: space-between;
                padding: 8px 12px;
                border-top: 1px solid var(--lab-line);
            }
            .laser-lab .lab-rotation {
                border-top: 0;
                padding-top: 8px;
                gap: 16px;
            }
            .laser-lab .lab-mirror-choice button {
                min-width: 36px;
            }
            .laser-lab .lab-angle-tools label {
                display: flex;
                align-items: center;
                gap: 6px;
            }
            .laser-lab .lab-angle-tools input {
                width: 70px;
                font-size: 13px;
                caret-color: var(--lab-accent);
                font-variant-numeric: tabular-nums;
            }
            .laser-lab .lab-guidance {
                flex-basis: 100%;
                color: var(--lab-muted);
                font-size: 13px;
            }
            .laser-lab .lab-hint {
                padding: 12px 16px;
                background: var(--lab-tint);
                color: var(--lab-ink);
            }
            .laser-lab footer {
                display: flex;
                align-items: center;
                gap: 16px;
                flex-wrap: wrap;
                min-height: 76px;
            }
            .laser-lab .lab-feedback {
                flex: 1 1 220px;
            }
            .laser-lab .lab-result {
                display: flex;
                align-items: center;
                gap: 12px;
                height: 80px;
                padding: 12px 16px;
                border-bottom: 1px solid var(--lab-line);
            }
            .laser-lab .lab-result[data-complete='true'] {
                background: var(--lab-tint);
            }
            .laser-lab .lab-feedback strong {
                display: inline-flex;
                align-items: center;
                gap: 8px;
                font-size: 14px;
                font-weight: 650;
            }
            .laser-lab .lab-feedback p {
                font-size: 13px;
                color: var(--lab-muted);
                margin-top: 3px;
            }
            .laser-lab .lab-run-status {
                flex: 1;
                color: var(--lab-muted);
                font-size: 13px;
            }
            .laser-lab footer ol {
                list-style: none;
                display: flex;
                gap: 10px;
                padding: 0;
                margin: 0;
                flex-wrap: wrap;
                font-size: 13px;
            }
            .laser-lab footer li {
                display: flex;
                align-items: center;
                gap: 5px;
                color: var(--lab-muted);
            }
            .laser-lab footer li.passed {
                color: var(--lab-ink);
                font-weight: 600;
            }
            .laser-lab .p-diagram-handle[data-transform-kind='resize'] {
                display: none;
            }
            .laser-lab .beam-dot {
                position: absolute;
                left: 0;
                top: 0;
                width: 9px;
                height: 9px;
                background: var(--lab-accent);
                border: 2px solid var(--lab-surface);
                border-radius: 50%;
                offset-anchor: center;
                animation: lab-travel 450ms linear both;
                pointer-events: none;
            }
            .laser-lab .lab-sr {
                position: absolute;
                width: 1px;
                height: 1px;
                padding: 0;
                overflow: hidden;
                clip-path: inset(50%);
                white-space: nowrap;
            }
            @keyframes lab-travel {
                from {
                    offset-distance: 0%;
                }
                to {
                    offset-distance: 100%;
                }
            }
            @media (prefers-reduced-motion: reduce) {
                .laser-lab .beam-dot,
                .laser-lab .receiver-pulse {
                    display: none;
                }
            }
            @media (max-width: 600px) {
                .laser-lab .lab-result {
                    height: 112px;
                    align-items: flex-start;
                    justify-content: center;
                    flex-direction: column;
                    gap: 8px;
                }
                .laser-lab .lab-result .lab-feedback {
                    flex: none;
                }
                .laser-lab .lab-header {
                    padding: 16px;
                }
                .laser-lab .lab-canvas {
                    height: 440px;
                }
                .laser-lab .lab-rotation {
                    padding: 12px;
                    gap: 6px;
                }
                .laser-lab .lab-tools {
                    left: 8px;
                }
            }
        `
    ],
    changeDetection: ChangeDetectionStrategy.OnPush,
    encapsulation: ViewEncapsulation.None
})
export class LaserLabTurnMirrorDoc {
    readonly levels = LEVELS;
    readonly index = signal(0);
    readonly generation = signal(0);
    readonly level = computed(() => LEVELS[this.index()]);
    private create(index: number) {
        const made = createDiagramStore(levelDocument(index));

        if (made.ok === false) throw new Error('Invalid Laser Lab level.');

        return made.value;
    }
    readonly store = signal(this.create(0));
    readonly instances = computed(() => [{ store: this.store(), generation: this.generation() }]);
    readonly snapshot = signal(this.store().getSnapshot());
    readonly policy = computed(() => ({ constraints: levelPolicy(this.snapshot()) }));
    readonly root = viewChild(DiagramRoot);
    readonly controlsOpen = signal(true);
    readonly hintOpen = signal(false);
    readonly message = signal('');
    readonly draftAngle = signal('90');
    readonly mirrors = computed(() => this.snapshot().nodes.filter((n) => n.type === 'mirror'));
    readonly gates = computed(() => this.snapshot().nodes.filter((n) => n.type === 'checkpoint'));
    readonly selected = computed(() => this.mirrors().find((n) => n.id === this.root()?.interaction().selectedIds[0]));
    readonly run = signal({ visible: 0, total: 0, playing: false, fired: false });
    readonly completionState = signal<CompletionState>({ active: false, levels: [], cue: 0 });
    readonly completion = new BeamCompletion((state) => this.completionState.set(state));
    readonly previewing = computed(() => {
        const root = this.root();

        root?.interaction();

        return root?.session().rotating ?? false;
    });
    readonly levelCompleted = computed(() => this.completionState().active && !this.previewing());
    readonly completionCue = computed(() => this.completionState().cue);
    readonly completedLevels = computed(() => this.completionState().levels);
    readonly allLevelsComplete = computed(() => this.completedLevels().length === LEVELS.length);
    nextLevel(): number {
        for (let offset = 1; offset <= LEVELS.length; offset++) {
            const next = (this.index() + offset) % LEVELS.length;

            if (!this.completedLevels().includes(next)) return next;
        }

        return 0;
    }
    replayLab(): void {
        this.completion.replay();
        this.changeLevel(0);
    }
    readonly playback = new BeamPlayback((state) => this.run.set(state));
    readonly reducedMotion = signal(false);
    readonly shot = signal(0);
    readonly result = computed(() => {
        const scene = this.root()?.scene();

        if (!scene) return null;

        const optics = sceneOptics(scene, this.snapshot());

        return traceBeam(optics.emitter, { x: 1, y: 0 }, optics.objects);
    });
    readonly complete = computed(() => this.run().fired && this.run().visible >= this.run().total);
    readonly path = computed(() => beamPath(this.levelCompleted() ? (this.result()?.segments ?? []) : (this.result()?.segments.slice(0, this.run().visible) ?? [])));
    readonly travelPath = computed(() => 'path("' + beamPath(this.result()?.segments.slice(Math.max(0, this.run().visible - 1), this.run().visible) ?? []) + '")');
    readonly playbackStatus = computed(() => {
        const run = this.run();

        if (!run.fired) return 'Beam ready';

        return (this.complete() ? 'Beam finished' : run.playing ? 'Following the beam' : 'Beam paused') + ' · segment ' + run.visible + ' of ' + run.total;
    });
    readonly status = computed(() => {
        const run = this.run(),
            result = this.result();

        if (run.fired && this.previewing()) return { title: result?.outcome === 'solved' ? 'Valid route preview' : 'Trying a reflection', detail: 'Release the mirror to keep it, or press Escape to cancel.' };

        if (this.levelCompleted()) return { title: this.allLevelsComplete() ? 'All levels complete' : 'Level complete', detail: this.allLevelsComplete() ? 'Every gate passed. Replay the lab.' : 'Every gate passed. Advance or fire again.' };

        if (!run.fired || !result) return { title: 'Ready for a reflection', detail: 'Turn a mirror, then fire. The beam must pass every gate.' };

        if (!this.complete())
            return {
                title: (run.playing ? 'Following the beam' : 'Beam paused') + ' · segment ' + run.visible + ' of ' + run.total,
                detail: run.playing ? 'Watch where each mirror sends the light.' : 'Use Step or Resume to follow the next reflection.'
            };

        switch (result.outcome) {
            case 'solved':
                return { title: 'Level complete', detail: 'Every gate passed. Advance or fire again.' };
            case 'missed':
                return { title: 'A gate was missed', detail: 'The receiver caught the beam, but it needs every checkpoint first.' };
            case 'blocked':
                return { title: 'Beam blocked', detail: 'The blocker stopped the beam. Turn the first mirror to take another route.' };
            case 'limit':
                return { title: 'Reflection limit reached', detail: 'The beam stopped after 24 segments. Turn D to break the loop.' };
            case 'escaped':
                return { title: 'Beam escaped', detail: 'The beam left the bench. Adjust the last mirror it reached and try again.' };
        }
    });
    passed(id: string): boolean {
        return (this.levelCompleted() || this.complete()) && !!this.result()?.checkpoints.includes(id);
    }
    angle(): number {
        return Math.round(((((this.selected()?.rotation ?? 0) % 360) + 360) % 360) * 10) / 10;
    }
    select(id: string): void {
        const root = this.root();

        if (!root) return;

        root.session().select([id]);
        root.session().focus(id);

        if (root.interaction().size.width < 420) {
            if (root.interaction().viewport.zoom < 0.7) root.session().zoomAt(0.8);

            root.session().reveal(id);
        }
    }
    rotate(degrees: number): void {
        const id = this.selected()?.id;

        if (!id) return;

        const result = this.root()?.session().edit({ kind: 'rotate', degrees }, [id]);

        this.message.set(result?.diagnostics[0]?.message ?? '');
    }
    updateAngle(event: Event): void {
        this.draftAngle.set((event.target as HTMLInputElement).value);
    }
    applyAngle(): void {
        const value = Number(this.draftAngle());

        if (!this.draftAngle().trim() || !Number.isFinite(value)) {
            this.message.set('Enter a finite angle in degrees.');

            return;
        }

        this.rotate(value - (this.selected()?.rotation ?? 0));
    }
    fire(): void {
        this.message.set('');
        this.shot.update((n) => n + 1);
        this.playback.fire(this.result()?.segments.length ?? 0, this.reducedMotion());
    }
    step(): void {
        this.message.set('');
        this.playback.step(this.result()?.segments.length ?? 0);
    }
    changeLevel(index: number, restart = false): void {
        if (!Number.isInteger(index) || index < 0 || index >= LEVELS.length) return;

        this.completion.clearActive(index, restart);

        this.playback.reset();
        this.message.set('');
        this.hintOpen.set(false);
        this.index.set(index);
        const previous = this.store();
        const next = this.create(index);

        this.snapshot.set(next.getSnapshot());
        this.generation.update((value) => value + 1);
        this.store.set(next);
        previous.dispose();
    }
    constructor() {
        let initialized: DiagramRoot | undefined,
            signature = '',
            selection = '',
            framed: DiagramRoot | undefined;

        afterRenderEffect(() => {
            const root = this.root();

            if (!root) return;

            if (root !== initialized) {
                initialized = root;
                signature = '';
                untracked(() => this.select('A'));
            }

            const size = root.interaction().size;

            if (root !== framed && size.width > 0 && size.height > 0) {
                framed = root;
                if (size.width < 420)
                    untracked(() => {
                        root.session().zoomAt(0.8);
                        root.session().reveal('A');
                    });
            }

            const selected = this.selected(),
                selectedKey = selected ? selected.id + ':' + selected.rotation : '';

            if (selectedKey !== selection) {
                selection = selectedKey;
                untracked(() => this.draftAngle.set(String(this.angle())));
            }

            const result = this.result(),
                next = JSON.stringify([result, this.mirrors().map((node) => [node.id, node.rotation])]);

            if (signature && next !== signature)
                untracked(() => {
                    this.playback.recompute(result?.segments.length ?? 0);
                });

            signature = next;
            const activated = this.run().fired,
                preview = this.previewing();

            untracked(() => this.completion.observe(this.index(), activated, result?.outcome === 'solved', preview));
        });

        const hidden = () => {
            if (document.hidden) this.playback.pause();
        };

        const media = typeof window === 'undefined' ? null : window.matchMedia('(prefers-reduced-motion: reduce)');

        const motion = () => {
            this.reducedMotion.set(media?.matches ?? false);
            if (media?.matches) this.playback.recompute(this.result()?.segments.length ?? 0);
        };

        this.reducedMotion.set(media?.matches ?? false);
        if (typeof document !== 'undefined') document.addEventListener('visibilitychange', hidden);

        media?.addEventListener('change', motion);
        inject(DestroyRef).onDestroy(() => {
            this.playback.dispose();
            if (typeof document !== 'undefined') document.removeEventListener('visibilitychange', hidden);

            media?.removeEventListener('change', motion);
            this.store().dispose();
        });
    }
}
