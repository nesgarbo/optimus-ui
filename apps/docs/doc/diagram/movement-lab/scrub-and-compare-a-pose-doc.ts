import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';
import { DiagramExampleExport } from '@/doc/diagram/shared/diagram-example-export';
import { DOCUMENT } from '@angular/common';
import { afterNextRender, afterRenderEffect, ChangeDetectionStrategy, Component, computed, DestroyRef, ElementRef, inject, signal, untracked, viewChild, ViewEncapsulation } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { DiagramCommandButton, DiagramModule, DiagramRoot, createDiagramStore } from '@openng/optimus-ui/diagram';
import { ButtonDirective } from '@openng/optimus-ui/button';
import { Select } from '@openng/optimus-ui/select';
import { Slider } from '@openng/optimus-ui/slider';
import { RECORDINGS, JOINTS, LAST_FRAME, FRAME_MS, FIXED, poseAt, poseDocument, jointAngle, referenceGeometry, type RecordingId, type JointId } from '@/doc/diagram/movement-lab/pose';
import { MotionPlayback } from '@/doc/diagram/movement-lab/playback';
import { MotionIcon } from '@/doc/diagram/movement-lab/motion-icon';
import { motionStyles } from '@/doc/diagram/movement-lab/styles';

@Component({
    selector: 'diagram-movement-lab-scrub-doc',
    imports: [AppCode, AppDocSectionText, DiagramExampleExport, FormsModule, DiagramModule, DiagramCommandButton, ButtonDirective, Select, Slider, MotionIcon],
    template: `
        <app-docsectiontext>
            <p>
                Two original synthetic recordings each hold sixteen keyframes over 4.5 seconds: a seated knee extension and an ankle sweep. An original side-profile leg and foot rest beside a simple seat and platform. Choose a recording, scrub its
                frame strip and inspect the knee or the ankle. The numbers are drawing coordinates; no coordinate or angle is a patient measurement or a clinical target.
            </p>
        </app-docsectiontext>
        <div class="card p-0! overflow-hidden">
            <section class="movement-lab">
                <p-diagram-root #diagram="pDiagramRoot" [store]="store" pageId="motion" [editingOptions]="editing" [navigationOptions]="{ fitMaxZoom: 1.2, minZoom: 0.2 }" [showDefaultDiagnostics]="false">
                    <diagram-example-export filename="movement-lab" />
                    <header class="motion-heading">
                        <div>
                            <h3>Movement Lab · seated motion study</h3>
                            <p>Knee and ankle · original synthetic coordinates</p>
                        </div>
                        <div class="motion-field">
                            <label for="motion-recording">Recording</label
                            ><p-select inputId="motion-recording" ariaLabel="Recording" [options]="recordings" optionLabel="label" optionValue="value" [ngModel]="recording()" (ngModelChange)="switchRecording($event)" appendTo="body" />
                        </div>
                    </header>
                    <div class="motion-scrub">
                        <div class="motion-frame-line">
                            <label for="motion-frame">Scrub the recording</label><span id="motion-frame-readout">Frame {{ frame().toFixed(1) }} / {{ lastFrame }} · {{ time() }} s</span>
                        </div>
                        <p-slider
                            [style.--motion-frame-position]="(frame() / lastFrame) * 100 + '%'"
                            [min]="0"
                            [max]="lastFrame"
                            [step]="1"
                            [ngModel]="frame()"
                            (ngModelChange)="scrub($event)"
                            ariaLabel="Recording frame"
                            [pt]="{
                                input: { id: 'motion-frame', 'aria-describedby': 'motion-frame-readout', 'aria-valuetext': 'Pose frame ' + frame().toFixed(1) + ', ' + time() + ' seconds; scrub in whole keyframes' }
                            }"
                        />
                        <div class="motion-actions">
                            <button #playAction pButton type="button" (click)="togglePlayback()">{{ playing() ? 'Pause' : frame() === lastFrame ? 'Replay' : 'Play' }}</button
                            ><button pButton type="button" severity="secondary" [outlined]="true" (click)="step($event)" [disabled]="frame() === lastFrame">Step</button
                            ><button pButton type="button" severity="secondary" [text]="true" (click)="reset()">Reset</button>
                        </div>
                    </div>
                    <div class="motion-inspection">
                        <div class="motion-field">
                            <label for="motion-joint">Inspect joint</label
                            ><p-select inputId="motion-joint" ariaLabel="Inspect joint" [options]="joints" optionLabel="label" optionValue="value" [ngModel]="selected()" (ngModelChange)="chooseJoint($event)" appendTo="body" />
                        </div>
                        <div class="motion-angle">
                            <strong>{{ angleText(currentAngle()) }}</strong
                            ><span>{{ jointName() }} · geometric angle</span>
                        </div>
                        <div class="motion-comparison">
                            <button #pinAction pButton type="button" severity="secondary" [outlined]="true" (click)="pin()">{{ reference() === null ? 'Pin reference' : 'Replace reference' }}</button>
                            @if (reference() !== null) {
                                <button pButton type="button" severity="secondary" [text]="true" (click)="clearReference($event)">Clear</button
                                ><span>Reference {{ reference()!.toFixed(1) }} · {{ angleText(referenceAngle()) }} · {{ difference() }}</span>
                            } @else {
                                <span>Pin a frame to compare its outline and angle.</span>
                            }
                        </div>
                    </div>
                    <div class="motion-stage">
                        <p-diagram-viewport label="Synthetic seated leg and foot study" [autoFit]="false" [virtualization]="{ overviewZoom: 0 }">
                            @if (reference() !== null) {
                                <svg class="motion-reference" aria-hidden="true">
                                    @for (part of ghost(); track part.id) {
                                        <g [attr.transform]="part.matrix">
                                            <path [attr.transform]="'translate(' + part.pad + ' 0)'" [attr.d]="part.outline" />
                                        </g>
                                    }
                                </svg>
                            }
                        </p-diagram-viewport>
                        <div class="motion-tools" role="group" aria-label="Pose navigation">
                            <button pButton type="button" severity="secondary" [text]="true" pDiagramCommand="pan" aria-label="Pan pose"><motion-icon name="pan" /></button
                            ><button pButton type="button" severity="secondary" [text]="true" pDiagramCommand="zoom-out" aria-label="Zoom out"><motion-icon name="minus" /></button
                            ><button pButton type="button" severity="secondary" [text]="true" pDiagramCommand="zoom-in" aria-label="Zoom in"><motion-icon name="plus" /></button
                            ><button pButton type="button" severity="secondary" [text]="true" (click)="fit()" aria-label="Fit movement"><motion-icon /></button><span>{{ (diagram.interaction().viewport.zoom * 100).toFixed(0) }}%</span>
                        </div>
                    </div>
                    <footer class="motion-footer">
                        <p role="status" aria-live="polite">{{ feedback() }}</p>
                        <span>{{ reduced() ? 'Reduced motion · frame by frame' : 'Smooth playback' }} · illustrative geometry</span>
                    </footer>
                    <ng-template pDiagramNodeDef="motion-frame"><span></span></ng-template>
                    <ng-template pDiagramNodeDef="motion-contour" let-node="node">
                        <svg class="motion-contour" [class.motion-thigh]="node.data?.['part'] === 'thigh'" [class.motion-foot]="node.data?.['part'] === 'foot'" [attr.viewBox]="'0 0 ' + node.bounds.width + ' ' + node.bounds.height" aria-hidden="true">
                            <g [attr.transform]="'translate(' + node.data?.['pad'] + ' 0)'">
                                <path class="motion-outline" [attr.d]="node.data?.['outline']" />
                                <path class="motion-detail" [attr.d]="node.data?.['detail']" />
                            </g>
                        </svg>
                    </ng-template>
                    <ng-template pDiagramNodeDef="motion-support" let-node="node">
                        <svg class="motion-support" [attr.viewBox]="'0 0 ' + node.bounds.width + ' ' + node.bounds.height" aria-hidden="true">
                            <path [attr.d]="node.data?.['outline']" />
                            <path class="motion-detail" [attr.d]="node.data?.['detail']" />
                        </svg>
                    </ng-template>
                    <ng-template pDiagramNodeDef="motion-joint" let-node="node"
                        ><button
                            pButton
                            type="button"
                            class="motion-joint"
                            [class.motion-joint-selected]="node.id === 'joint-' + selected()"
                            [attr.aria-label]="'Inspect ' + node.data?.['joint']"
                            tabindex="-1"
                            (pointerdown)="$event.stopPropagation()"
                            (keydown)="$event.stopPropagation()"
                            (click)="chooseJoint(node.data?.['joint'])"
                        ></button
                    ></ng-template>
                </p-diagram-root>
            </section>
        </div>
        <app-code></app-code>
        <app-docsectiontext>
            <ol class="list-decimal pl-6 grid gap-2">
                <li>
                    In <b>Seated knee extension</b> the knee angle of the first frame is 90°. Choose <b>Pin reference</b> and scrub to the last frame: its geometric knee angle becomes 170°, the dashed contour keeps the first pose and the comparison
                    reads +80°.
                </li>
                <li>Choose <b>Knee</b> or <b>Ankle</b> in <i>Inspect joint</i>, or select its marker in the drawing. The named choice and the marker inspect the same coordinate vectors.</li>
                <li>
                    <b>Play</b> runs to the final frame and stops. <b>Pause</b> holds the current interpolated pose and <b>Step</b> pauses and advances to the next whole keyframe. <b>Replay</b> starts again, and the surrounding controls stay above
                    the study.
                </li>
                <li>
                    Choose <b>Ankle sweep</b>. The thigh, knee and ankle position stay fixed while the foot rotates: the angle is 102° at frame 0, 64° at frame 8 and 102° at frame 15. The synthetic values are examples and not a recommended range of
                    motion. A change of recording restores the first frame, selects the relevant joint and clears the incompatible reference.
                </li>
                <li>
                    Pan or zoom with the floating controls; the reference keeps the same contour and world transform. <b>Fit</b> restores the fixed complete movement envelope and <b>Reset</b> returns to the first frame, clears the reference and fits.
                </li>
            </ol>
        </app-docsectiontext>
    `,
    styles: [motionStyles],
    changeDetection: ChangeDetectionStrategy.OnPush,
    encapsulation: ViewEncapsulation.None
})
export class MovementLabScrubDoc {
    readonly root = viewChild(DiagramRoot);
    readonly playAction = viewChild<ElementRef<HTMLButtonElement>>('playAction');
    readonly pinAction = viewChild<ElementRef<HTMLButtonElement>>('pinAction');
    readonly recordings = RECORDINGS;
    readonly joints = JOINTS;
    readonly lastFrame = LAST_FRAME;
    readonly recording = signal<RecordingId>('knee');
    readonly frame = signal(0);
    readonly playing = signal(false);
    readonly reduced = signal(false);
    readonly reference = signal<number | null>(null);
    readonly feedback = signal('Scrub a frame, inspect a joint and pin a reference to compare.');
    readonly store = this.createStore();
    readonly editing = { constraints: new Map(this.store.getSnapshot().nodes.map((n) => [n.id, FIXED])), shortcuts: [] };
    readonly selected = computed<JointId>(
        () =>
            JOINTS.find((j) =>
                this.root()
                    ?.interaction()
                    .selectedIds.includes('joint-' + j.value)
            )?.value ?? (this.recording() === 'knee' ? 'knee' : 'ankle')
    );
    readonly jointName = computed(() => JOINTS.find((j) => j.value === this.selected())!.label);
    readonly currentPose = computed(() => poseAt(this.recording(), this.frame()));
    readonly currentAngle = computed(() => jointAngle(this.currentPose(), this.selected()));
    readonly referenceAngle = computed(() => (this.reference() === null ? null : jointAngle(poseAt(this.recording(), this.reference()!), this.selected())));
    readonly difference = computed(() => {
        const a = this.currentAngle(),
            b = this.referenceAngle();

        if (a === null || b === null) return 'comparison unavailable';

        const delta = Math.round((a - b) * 10) / 10;

        return (delta >= 0 ? '+' : '') + delta.toFixed(1) + '° change';
    });
    readonly ghost = computed(() => (this.reference() === null ? [] : referenceGeometry(this.recording(), this.reference()!)));
    readonly time = computed(() => ((this.frame() * FRAME_MS) / 1000).toFixed(2));
    private revision = 0;
    private framed = false;
    readonly playback = new MotionPlayback(
        { now: () => performance.now(), request: (fn) => requestAnimationFrame(fn), cancel: (id) => cancelAnimationFrame(id) },
        (frame) => this.showFrame(frame),
        (playing) => {
            this.playing.set(playing);
            if (!playing && this.frame() === LAST_FRAME) this.feedback.set('Recording complete. Scrub to compare or Replay.');
        },
        () => this.reduced()
    );
    constructor() {
        const destroy = inject(DestroyRef),
            doc = inject(DOCUMENT);

        destroy.onDestroy(() => {
            this.playback.dispose();
            this.store.dispose();
        });
        afterNextRender(() => {
            const media = doc.defaultView?.matchMedia('(prefers-reduced-motion: reduce)');

            if (!media) return;

            this.reduced.set(media.matches);

            const preference = () => {
                this.pause();
                this.reduced.set(media.matches);
            };

            const visibility = () => {
                if (doc.hidden && this.playing()) {
                    this.playback.visibility(true);
                    this.feedback.set('Playback paused while the page is hidden.');
                }
            };

            media.addEventListener('change', preference);
            doc.addEventListener('visibilitychange', visibility);
            destroy.onDestroy(() => {
                media.removeEventListener('change', preference);
                doc.removeEventListener('visibilitychange', visibility);
            });
        });
        afterRenderEffect(() => {
            if (!this.root()?.interaction().size.width || this.framed) return;

            this.framed = true;
            untracked(() => {
                this.fit();
                this.chooseJoint('knee');
            });
        });
    }
    private createStore() {
        const made = createDiagramStore(poseDocument('knee', 0), { mode: 'controlled' });

        if (made.ok === false) throw Error('Invalid movement sample.');

        return made.value;
    }
    private showFrame(frame: number) {
        const revision = ++this.revision,
            result = this.store.synchronize(poseDocument(this.recording(), frame), revision, 'pose-' + revision);

        if (result.status === 'committed' || result.status === 'noop') this.frame.set(frame);
        else {
            this.playback.pause();
            this.feedback.set('This frame could not be shown. Choose another frame or Reset.');
        }
    }
    angleText(value: number | null) {
        return value === null ? 'Unavailable' : value.toFixed(1) + '°';
    }
    chooseJoint(id: unknown) {
        if (!JOINTS.some((j) => j.value === id)) return;

        this.root()
            ?.session()
            .select(['joint-' + id]);
        this.root()
            ?.session()
            .focus('joint-' + id);
    }
    fit() {
        this.root()?.session().fit(['framing'], 16);
    }
    scrub(frame: number) {
        this.playback.seek(frame);
        this.feedback.set('Showing frame ' + this.frame().toFixed(1) + '. Choose a joint or pin this pose.');
    }
    togglePlayback() {
        if (this.playing()) this.pause();
        else {
            this.playback.play();
            this.feedback.set('Playing ' + RECORDINGS.find((r) => r.value === this.recording())!.label + '. Pause to inspect a pose.');
        }
    }
    pause() {
        this.playback.pause();
        this.feedback.set('Paused at frame ' + this.frame().toFixed(1) + '.');
    }
    step(event: Event) {
        this.playback.step();
        const trigger = event.currentTarget as HTMLButtonElement | null;

        if (this.frame() === LAST_FRAME && trigger?.ownerDocument.activeElement === trigger) this.playAction()?.nativeElement.focus();

        this.feedback.set('Showing frame ' + this.frame().toFixed(1) + '.');
    }
    pin() {
        this.playback.pause();
        this.reference.set(this.frame());
        this.feedback.set('Reference pinned at frame ' + this.frame().toFixed(1) + '. Scrub to compare.');
    }
    clearReference(event: Event) {
        const trigger = event.currentTarget as HTMLButtonElement | null;

        if (trigger?.ownerDocument.activeElement === trigger) this.pinAction()?.nativeElement.focus();

        this.reference.set(null);
        this.feedback.set('Reference cleared.');
    }
    switchRecording(id: RecordingId) {
        if (!RECORDINGS.some((r) => r.value === id)) return;

        this.playback.pause();
        this.recording.set(id);
        this.reference.set(null);
        this.playback.seek(0);
        this.chooseJoint(id === 'knee' ? 'knee' : 'ankle');
        this.fit();
        this.feedback.set('Recording changed. First frame shown; reference cleared.');
    }
    reset() {
        this.playback.seek(0);
        this.reference.set(null);
        this.fit();
        this.feedback.set('First frame restored. Reference cleared.');
    }
}
