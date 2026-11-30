import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';
import { DiagramExampleExport } from '@/doc/diagram/shared/diagram-example-export';
import { DOCUMENT } from '@angular/common';
import { afterNextRender, afterRenderEffect, ChangeDetectionStrategy, Component, DestroyRef, ElementRef, computed, inject, signal, untracked, viewChild, viewChildren, ViewEncapsulation } from '@angular/core';
import { DiagramCommandButton, DiagramModule, DiagramRoot, createDiagramStore } from '@openng/optimus-ui/diagram';
import type { DiagramSessionState } from '@openng/optimus-ui/types/diagram';
import { ButtonDirective } from '@openng/optimus-ui/button';
import { FormsModule } from '@angular/forms';
import { Checkbox } from '@openng/optimus-ui/checkbox';
import { TeardownClock } from '@/doc/diagram/device-teardown/clock';
import { PARTS, partById, type PartId } from '@/doc/diagram/device-teardown/fixture';
import { callouts, deviceDocument, FIXED, initialState, visiblePart, inspectPart, isolatePart } from '@/doc/diagram/device-teardown/scene';
import { teardownStyles, detailStyles } from '@/doc/diagram/device-teardown/styles';

@Component({
    selector: 'diagram-device-teardown-explore-doc',
    imports: [AppCode, AppDocSectionText, DiagramExampleExport, FormsModule, DiagramModule, DiagramCommandButton, ButtonDirective, Checkbox],
    template: `
        <app-docsectiontext>
            <p>
                This fictional tablet starts assembled, with a slim bezel around a full-size display. Its ten components are a rear cover, battery pack, chassis rail, logic board, front camera, USB-C connector, adhesive seal, touchscreen, cover glass
                and front bezel. The geometric parts form an original, unitless 2D illustration with no real device measurements or hardware access. <b>Separate parts</b> moves them to an authored layout and <b>Assemble device</b> brings them back
                together.
            </p>
        </app-docsectiontext>
        <div class="card p-0! overflow-hidden">
            <section class="device-teardown" (keydown.escape)="clearSelection($event)">
                <p-diagram-root #diagram="pDiagramRoot" [store]="store" pageId="device" [editingOptions]="editing" [navigationOptions]="navigation" [showDefaultDiagnostics]="false">
                    <diagram-example-export filename="device-teardown" />
                    <header class="teardown-heading">
                        <div>
                            <h3>Device Teardown · inside a tablet</h3>
                            <p>Ten parts, from enclosure to electronics · a fictional tablet</p>
                        </div>
                        <div class="teardown-actions">
                            <button pButton type="button" (click)="view(1)">Separate parts</button><button #assembledAction pButton type="button" severity="secondary" [outlined]="true" (click)="view(0)">Assemble device</button
                            ><button #pauseAction pButton type="button" severity="secondary" [text]="true" [disabled]="!playing() && !paused()" (click)="togglePause()">{{ playing() ? 'Pause' : paused() ? 'Resume' : 'Pause' }}</button
                            ><button pButton type="button" severity="secondary" [text]="true" (click)="reset()">Reset</button>
                        </div>
                    </header>
                    <div class="teardown-options">
                        <div class="teardown-assembly">
                            <button pButton type="button" severity="secondary" [outlined]="true" (click)="startAssembly()">Assembly steps</button
                            ><button pButton type="button" severity="secondary" [text]="true" [disabled]="state().mode !== 'assembly' || state().step === parts.length" (click)="stepAssembly($event)">Step assembly</button
                            ><span>{{ state().mode === 'assembly' ? state().step + ' / ' + parts.length + ' installed' : 'Install parts in order' }}</span>
                        </div>
                        <div class="teardown-housing">
                            <div class="teardown-toggle">
                                <p-checkbox inputId="device-front" ariaLabel="Show front bezel" [binary]="true" [ngModel]="state().front" (ngModelChange)="housing('front', $event)" /><label for="device-front">Front bezel</label>
                            </div>
                            <div class="teardown-toggle">
                                <p-checkbox inputId="device-rear" ariaLabel="Show rear cover" [binary]="true" [ngModel]="state().rear" (ngModelChange)="housing('rear', $event)" /><label for="device-rear">Rear cover</label>
                            </div>
                        </div>
                    </div>
                    <div class="teardown-inspection" role="group" aria-label="Part inspection">
                        @if (selected(); as p) {
                            <div class="teardown-inspection-title">
                                <strong>{{ p.short }}</strong
                                ><span>{{ hiddenSelected() ? 'Housing hidden' : state().isolated ? 'Isolated view' : 'Selected in device' }}</span>
                            </div>
                            <div class="teardown-detail-actions">
                                @if (hiddenSelected()) {
                                    <button pButton type="button" severity="secondary" [outlined]="true" (click)="housing(p.id === 'front' ? 'front' : 'rear', true, $event)">Reveal layer</button>
                                }
                                <button #isolateAction pButton type="button" severity="secondary" [outlined]="true" [disabled]="hiddenSelected()" [attr.aria-pressed]="state().isolated" (click)="toggleIsolation()">
                                    {{ state().isolated ? 'Show all parts' : 'Isolate part' }}
                                </button>
                                @if (state().isolated) {
                                    <button pButton type="button" severity="secondary" [outlined]="true" (click)="fitPart()">Fit part</button>
                                }
                                <button pButton type="button" severity="secondary" [text]="true" aria-label="Clear selection" (click)="clearSelection($event)"><i class="pi pi-times" aria-hidden="true"></i><span>Clear</span></button>
                            </div>
                        } @else {
                            <p>Select a part to inspect. Click it again or press Escape to clear.</p>
                        }
                    </div>
                    <div class="teardown-stage">
                        <p-diagram-viewport label="Original tablet illustration with ten selectable physical parts" [autoFit]="false" [virtualization]="{ overviewZoom: 0 }">
                            <svg class="teardown-callouts" aria-hidden="true">
                                @for (c of labels(); track c.id) {
                                    <line [attr.x1]="c.start.x" [attr.y1]="c.start.y" [attr.x2]="c.end.x" [attr.y2]="c.end.y" />
                                    <text [attr.x]="c.end.x" [attr.y]="c.end.y + 15" text-anchor="middle">{{ c.name }}</text>
                                }
                            </svg>
                        </p-diagram-viewport>
                        <div class="teardown-tools" role="group" aria-label="Device navigation">
                            <button pButton type="button" severity="secondary" [text]="true" pDiagramCommand="pan" aria-label="Pan device"><i class="pi pi-arrows-alt" aria-hidden="true"></i></button
                            ><button pButton type="button" severity="secondary" [text]="true" pDiagramCommand="zoom-out" aria-label="Zoom out"><i class="pi pi-search-minus" aria-hidden="true"></i></button
                            ><button pButton type="button" severity="secondary" [text]="true" pDiagramCommand="zoom-in" aria-label="Zoom in"><i class="pi pi-search-plus" aria-hidden="true"></i></button
                            ><button pButton type="button" severity="secondary" [text]="true" (click)="fit()" aria-label="Fit parts"><i class="pi pi-expand" aria-hidden="true"></i></button
                            ><button pButton type="button" severity="secondary" [text]="true" (click)="fitDevice()">Fit device</button><span>{{ (diagram.interaction().viewport.zoom * 100).toFixed(0) }}%</span>
                        </div>
                    </div>
                    @if (selected(); as p) {
                        <section class="teardown-detail" role="region" aria-label="Part detail">
                            <h4>{{ p.name }}</h4>
                            <p>{{ p.role }}</p>
                        </section>
                    }
                    <div class="teardown-outline" role="group" aria-label="Tablet parts">
                        @for (p of parts; track p.id; let i = $index) {
                            <button
                                #outlineAction
                                pButton
                                type="button"
                                severity="secondary"
                                [text]="true"
                                (click)="choose(p.id, $event)"
                                [attr.data-part]="p.id"
                                [attr.aria-pressed]="state().selected === p.id"
                                [attr.aria-label]="'Inspect ' + p.name"
                            >
                                <span class="teardown-number">{{ i + 1 }}</span
                                ><span>{{ p.name }}</span>
                                @if ((p.id === 'front' && !state().front) || (p.id === 'rear' && !state().rear)) {
                                    <span class="teardown-hidden">Hidden</span>
                                }
                            </button>
                        }
                    </div>
                    <footer class="teardown-footer">
                        <p role="status" aria-live="polite">{{ feedback() }}</p>
                        <span>{{ reduced() ? 'Reduced motion · exact placements' : 'Bounded view transitions' }} · Original unitless illustration</span>
                    </footer>
                    <ng-template pDiagramNodeDef="device-frame"><span></span></ng-template>
                    <ng-template pDiagramNodeDef="device-group"><span></span></ng-template>
                    <ng-template pDiagramNodeDef="device-part" let-node="node">
                        <button
                            pButton
                            type="button"
                            class="teardown-part"
                            tabindex="-1"
                            [class.is-selected]="state().selected === node.id"
                            [attr.aria-label]="'Inspect ' + part(node.id).name"
                            [attr.aria-pressed]="state().selected === node.id"
                            (pointerdown)="$event.stopPropagation()"
                            (keydown)="partKeydown($event)"
                            (click)="choose(part(node.id).id, $event)"
                        >
                            @switch (node.id) {
                                @case ('rear') {
                                    <svg viewBox="0 0 175 250" aria-hidden="true">
                                        <rect class="td-metal" x="4" y="4" width="167" height="242" rx="17" />
                                        <rect class="td-recess" x="10" y="10" width="155" height="230" rx="12" />
                                        <path class="td-line" d="M32 14V34H143V14M32 236V217H143V236M14 50H25V200H14M161 50H150V200H161" />
                                        @for (x of [21, 154]; track x) {
                                            @for (y of [22, 228]; track y) {
                                                <circle class="td-metal" [attr.cx]="x" [attr.cy]="y" r="5" />
                                                <circle class="td-hole" [attr.cx]="x" [attr.cy]="y" r="2" />
                                            }
                                        }
                                        <rect class="td-shell" x="52" y="92" width="71" height="61" rx="4" />
                                        <text class="td-mark" x="87.5" y="114" text-anchor="middle">TABLET / 01</text>
                                        <text class="td-micro" x="87.5" y="127" text-anchor="middle">ORIGINAL SAMPLE DEVICE</text>
                                        <path class="td-line" d="M65 137H110M65 141H96" />
                                        <rect class="td-cut" x="75" y="237" width="25" height="6" rx="3" />
                                    </svg>
                                }
                                @case ('cell') {
                                    <svg viewBox="0 0 140 105" aria-hidden="true">
                                        <path class="td-metal" d="M6 4H123L131 12V95L123 102H6Z" />
                                        <path class="td-line" d="M12 5V101M122 8V98M15 10H118M15 95H118M67 11V94" />
                                        <rect class="td-shell" x="25" y="27" width="81" height="51" rx="3" />
                                        <text class="td-mark" x="35" y="42">RECHARGEABLE</text>
                                        <text class="td-mark" x="35" y="54">Li-ion</text>
                                        <text class="td-micro" x="35" y="68">ILLUSTRATIVE BATTERY PACK</text>
                                        <path class="td-contact" d="M131 20H138V33H131M131 43H138V56H131" />
                                        <path class="td-line" d="M110 24H116M113 21V27M110 50H116" />
                                    </svg>
                                }
                                @case ('rail') {
                                    <svg viewBox="0 0 170 46" aria-hidden="true">
                                        <path class="td-metal" d="M10 4H160L166 10V36L160 42H10L4 36V10Z" />
                                        <path class="td-line" d="M38 10H132M38 36H132" />
                                        <rect class="td-cut" x="46" y="16" width="78" height="14" rx="5" />
                                        @for (x of [23, 147]; track x) {
                                            <rect class="td-hole" [attr.x]="x - 5" y="12" width="10" height="22" rx="5" />
                                            <path class="td-line" [attr.d]="'M' + (x - 10) + ' 9V37M' + (x + 10) + ' 9V37'" />
                                        }
                                    </svg>
                                }
                                @case ('board') {
                                    <svg viewBox="0 0 175 165" aria-hidden="true">
                                        <path class="td-board" d="M15 4H160L171 15V150L160 161H15L4 150V15Z" />
                                        <path class="td-board-edge" d="M19 10H155L165 20V145L154 155H20L10 145V20Z" />
                                        <path
                                            class="td-trace"
                                            d="M31 25H48L61 38V55M32 32H43L54 43V65H65M19 49H35V81H65M19 56H29V87H65M82 27V52M91 27V52M109 26H121V63H111M151 46H133V76H111M151 53H139V83H111M151 106H125L112 119H97V105M151 114H133L119 128H88V105M38 145V116H69V105M45 145V123H76V105"
                                        />
                                        <rect class="td-chip" x="65" y="54" width="46" height="51" rx="2" />
                                        <circle class="td-chip-mark" cx="71" cy="61" r="2" />
                                        <text class="td-chip-text" x="88" y="82" text-anchor="middle">MCU</text>
                                        <path class="td-line td-chip-rule" d="M75 89H100M75 93H94" />
                                        @for (y of [62, 69, 76, 83, 90, 97]; track y) {
                                            <path class="td-pins" [attr.d]="'M59 ' + y + 'H65M111 ' + y + 'H117'" />
                                        }
                                        @for (x of [73, 80, 87, 94, 101]; track x) {
                                            <path class="td-pins" [attr.d]="'M' + x + ' 48V54M' + x + ' 105V111'" />
                                        }
                                        <rect class="td-metal" x="68" y="16" width="31" height="13" rx="2" />
                                        <rect class="td-chip" x="19" y="93" width="24" height="18" rx="1" />
                                        <path class="td-pins" d="M22 89V93M28 89V93M34 89V93M40 89V93M22 111V115M28 111V115M34 111V115M40 111V115" />
                                        @for (y of [32, 47, 62, 77]; track y) {
                                            <rect class="td-component" x="146" [attr.y]="y" width="12" height="6" rx="1" />
                                            <path class="td-contact" [attr.d]="'M146 ' + y + 'v6M158 ' + y + 'v6'" />
                                        }
                                        <rect class="td-shell" x="63" y="138" width="54" height="13" rx="2" />
                                        @for (x of [69, 77, 85, 93, 101, 109]; track x) {
                                            <path class="td-pins" [attr.d]="'M' + x + ' 137V151'" />
                                        }
                                        @for (x of [18, 157]; track x) {
                                            @for (y of [18, 147]; track y) {
                                                <circle class="td-contact" [attr.cx]="x" [attr.cy]="y" r="5.5" />
                                                <circle class="td-hole" [attr.cx]="x" [attr.cy]="y" r="2.5" />
                                            }
                                        }
                                        <text class="td-board-text" x="25" y="64">J1</text>
                                        <text class="td-board-text" x="121" y="98">U2</text>
                                        <text class="td-board-text" x="22" y="133">REV 01</text>
                                    </svg>
                                }
                                @case ('sensor') {
                                    <svg viewBox="0 0 72 72" aria-hidden="true">
                                        <rect class="td-board" x="5" y="5" width="62" height="62" rx="5" />
                                        <rect class="td-metal" x="12" y="12" width="48" height="48" rx="9" />
                                        <circle class="td-chip" cx="36" cy="36" r="21" />
                                        <circle class="td-metal" cx="36" cy="36" r="15" />
                                        <circle class="td-vent" cx="36" cy="36" r="12" />
                                        <circle class="td-window" cx="36" cy="36" r="7" />
                                        <path class="td-line" d="M31 31A7 7 0 0 1 39 30" />
                                        @for (x of [9, 63]; track x) {
                                            <circle class="td-hole" [attr.cx]="x" cy="9" r="2" />
                                            <circle class="td-hole" [attr.cx]="x" cy="63" r="2" />
                                        }
                                    </svg>
                                }
                                @case ('jack') {
                                    <svg viewBox="0 0 60 40" aria-hidden="true">
                                        <path class="td-metal" d="M7 6H53V32H7ZM2 14H7V25H2ZM53 14H58V25H53Z" />
                                        <rect class="td-vent" x="10" y="10" width="40" height="18" rx="9" />
                                        <rect class="td-metal" x="17" y="17" width="26" height="4" rx="2" />
                                        @for (x of [20, 24, 28, 32, 36, 40]; track x) {
                                            <path class="td-pins" [attr.d]="'M' + x + ' 17V21M' + x + ' 32V37'" />
                                        }
                                        <path class="td-line" d="M9 7H51M13 30H47" />
                                    </svg>
                                }
                                @case ('gasket') {
                                    <svg viewBox="0 0 175 250" aria-hidden="true">
                                        <rect class="td-seal" x="8" y="8" width="159" height="234" rx="14" />
                                        <rect class="td-seal-detail" x="8" y="8" width="159" height="234" rx="14" />
                                        <path class="td-seal-tab" d="M5 47H13V59H5ZM162 47H170V59H162ZM5 191H13V203H5ZM162 191H170V203H162Z" />
                                    </svg>
                                }
                                @case ('display') {
                                    <svg viewBox="0 0 151 214" aria-hidden="true">
                                        <rect class="td-metal" x="1" y="1" width="149" height="212" rx="5" />
                                        <rect class="td-screen" x="3" y="3" width="145" height="208" rx="4" />
                                        <text class="td-screen-caption" x="13" y="16">09:41</text>
                                        <path class="td-screen-rule" d="M123 12h7v4h-7zM132 13v2M112 15v-2M116 15v-4" />
                                        <text class="td-screen-text" x="13" y="42">Workspace</text>
                                        <text class="td-screen-caption" x="13" y="53">A place for your ideas.</text>
                                        <rect class="td-screen-accent" x="13" y="65" width="125" height="65" rx="5" />
                                        <text class="td-screen-caption" x="23" y="79">SKETCHBOOK</text>
                                        <path class="td-screen-icon" d="M26 115L49 90L65 105L85 85L122 115ZM38 115L53 101M94 115L105 100" />
                                        <circle class="td-indicator" cx="117" cy="82" r="4" />
                                        <rect class="td-screen-panel" x="13" y="139" width="125" height="35" rx="5" />
                                        <text class="td-screen-caption" x="23" y="153">NOTES</text>
                                        <path class="td-screen-rule" d="M23 162H103M23 166H74" />
                                        @for (x of [43, 75.5, 108]; track x) {
                                            <circle class="td-screen-accent" [attr.cx]="x" cy="192" r="9" />
                                        }
                                        <path class="td-screen-icon" d="M39 188H47V196H39ZM72 189H79V196H72ZM72 186V190M79 186V190M105 188H111V195H105ZM109 186V189" />
                                        <path class="td-screen-rule" d="M64 207H87" />
                                    </svg>
                                }
                                @case ('window') {
                                    <svg viewBox="0 0 151 214" aria-hidden="true">
                                        <rect class="td-window" x="1" y="1" width="149" height="212" rx="5" />
                                        <path class="td-window-edge" d="M9 4H142Q147 4 147 9V205Q147 210 142 210H9Q4 210 4 205V9Q4 4 9 4Z" />
                                    </svg>
                                }
                                @case ('front') {
                                    <svg viewBox="0 0 175 250" aria-hidden="true">
                                        <path class="td-shell" fill-rule="evenodd" d="M21 4H154Q171 4 171 21V229Q171 246 154 246H21Q4 246 4 229V21Q4 4 21 4Z M17 17Q12 17 12 22V226Q12 231 17 231H158Q163 231 163 226V22Q163 17 158 17Z" />
                                        <path class="td-rim" d="M21 7H154Q168 7 168 21V229Q168 243 154 243H21Q7 243 7 229V21Q7 7 21 7Z" />
                                        <circle class="td-vent" cx="87.5" cy="10.5" r="2.1" />
                                        <circle class="td-window" cx="87.5" cy="10.5" r=".9" />
                                        <rect class="td-metal" x="73" y="237" width="29" height="2" rx="1" />
                                    </svg>
                                }
                            }
                            <svg class="teardown-selection" [attr.viewBox]="'0 0 ' + node.bounds.width + ' ' + node.bounds.height" aria-hidden="true">
                                <rect x="0" y="0" [attr.width]="node.bounds.width" [attr.height]="node.bounds.height" rx="2" [style.stroke-width.px]="2 / diagram.interaction().viewport.zoom" vector-effect="non-scaling-stroke" />
                            </svg>
                        </button>
                    </ng-template>
                </p-diagram-root>
            </section>
        </div>
        <app-code></app-code>
        <app-docsectiontext>
            <ol class="list-decimal pl-6 grid gap-2">
                <li>
                    Choose <b>Separate parts</b> to see the ten parts and their attached callouts. <b>Pause</b> holds the current placement and <b>Resume</b> continues it. <b>Assemble device</b> or <b>Separate parts</b> can reverse an unfinished
                    transition from its current positions.
                </li>
                <li>
                    Choose a part in the drawing or in the numbered outline. The surrounding parts stay visible and a short description opens directly below the canvas. Click the same part again, choose <b>Clear</b> above the canvas or press Escape
                    to clear the selection. <b>Isolate part</b> is an explicit action: in isolation, <b>Fit part</b> pauses any running transition and enlarges even the small camera module. <b>Show all parts</b> restores the surrounding device and
                    keeps the selection, and after Fit part it restores the previous camera too. Clear, Escape or selecting another part also restores that camera.
                </li>
                <li>
                    Turn <i>Front bezel</i> or <i>Rear cover</i> off to look inside. Their identities stay in the outline with a Hidden badge. Inspecting a hidden housing keeps the other parts visible, disables <b>Isolate part</b> and offers
                    <b>Reveal layer</b>. Hiding an isolated housing part also leaves isolation.
                </li>
                <li>
                    Choose <b>Assembly steps</b> to start with every part separated. Each <b>Step assembly</b> installs one part in outline order, from the rear cover to the front bezel. The installed count and the next-part guidance stop after ten
                    steps, and <b>Assemble device</b> returns every placement to the assembled arrangement through the same bounded transition.
                </li>
                <li>
                    Pan and zoom, or choose <b>Fit parts</b>, to inspect the whole exploded layout. <b>Fit device</b> frames the assembled envelope. Separate parts and Assembly steps frame all placements and Assemble device frames the tablet; these
                    arrangement actions leave isolation and keep the selected identity. Inspection, housing changes, Pause and Resume keep manual navigation. <b>Reset</b> restores assembled placements, both housing layers, no selection, a collapsed
                    detail and the initial framing.
                </li>
            </ol>
        </app-docsectiontext>
    `,
    styles: [teardownStyles, detailStyles],
    changeDetection: ChangeDetectionStrategy.OnPush,
    encapsulation: ViewEncapsulation.None
})
export class DeviceTeardownExploreDoc {
    readonly root = viewChild(DiagramRoot);
    readonly assembledAction = viewChild<ElementRef<HTMLButtonElement>>('assembledAction');
    readonly pauseAction = viewChild<ElementRef<HTMLButtonElement>>('pauseAction');
    readonly isolateAction = viewChild<ElementRef<HTMLButtonElement>>('isolateAction');
    readonly outlineActions = viewChildren<ElementRef<HTMLButtonElement>>('outlineAction');
    readonly navigation = { fitMaxZoom: 1.2, minZoom: 0.2, maxZoom: 16 };
    readonly state = signal(initialState());
    readonly parts = PARTS;
    readonly playing = signal(false);
    readonly paused = signal(false);
    readonly reduced = signal(false);
    readonly feedback = signal('Separate parts or choose a part to inspect.');
    readonly selected = computed(() => partById(this.state().selected));
    readonly hiddenSelected = computed(() => this.state().selected !== null && ((this.state().selected === 'front' && !this.state().front) || (this.state().selected === 'rear' && !this.state().rear)));
    readonly labels = computed(() => callouts(this.state()));
    readonly store = this.createStore();
    readonly editing = { constraints: new Map(this.store.getSnapshot().nodes.map((n) => [n.id, FIXED])), shortcuts: [] };
    private revision = 0;
    private framed = false;
    private pendingRevealFocus = false;
    private inspectionViewport: DiagramSessionState['viewport'] | null = null;
    readonly clock = new TeardownClock(
        { now: () => performance.now(), request: (fn) => requestAnimationFrame(fn), cancel: (id) => cancelAnimationFrame(id) },
        (s, playing) => {
            const result = this.store.synchronize(deviceDocument(s), ++this.revision, 'device-' + this.revision);

            if (!['committed', 'noop'].includes(result.status)) throw Error('Device presentation rejected.');

            this.state.set(s);
            this.playing.set(playing);
            this.paused.set(!playing && this.clock.hasRemaining());
            const pause = this.pauseAction()?.nativeElement;

            if (!playing && !this.paused() && pause && pause.ownerDocument.activeElement === pause) this.assembledAction()?.nativeElement.focus();

            this.feedback.set(
                playing
                    ? s.mode === 'exploded'
                        ? 'Separating parts. Pause, inspect or reverse with Assemble device.'
                        : 'Assembling device. Pause, inspect or reverse with Separate parts.'
                    : this.paused()
                      ? 'View paused. Resume or choose another arrangement.'
                      : s.mode === 'assembly'
                        ? s.step === 0
                            ? 'Assembly ready. Step installs the rear cover first.'
                            : s.step === PARTS.length
                              ? 'Assembly complete. Inspect a part or choose Assemble device.'
                              : 'Installed ' + PARTS[s.step - 1].name + '. Step installs ' + PARTS[s.step].name + '.'
                        : s.mode === 'exploded'
                          ? 'Parts separated. Choose a part; pan or Fit parts to explore.'
                          : 'Device assembled. Separate parts or choose a part to inspect.'
            );
        },
        () => this.reduced()
    );
    constructor() {
        const destroy = inject(DestroyRef),
            doc = inject(DOCUMENT);

        destroy.onDestroy(() => {
            this.clock.dispose();
            this.store.dispose();
        });
        afterNextRender(() => {
            const media = doc.defaultView?.matchMedia('(prefers-reduced-motion: reduce)');

            if (!media) return;

            this.reduced.set(media.matches);

            const preference = () => {
                this.clock.pause();
                this.reduced.set(media.matches);
            };

            const visibility = () => {
                if (doc.hidden && this.playing()) {
                    this.clock.visibility(true);
                    this.feedback.set('View paused while hidden. Resume when ready.');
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
            const root = this.root();

            if (root?.interaction().size.width && !this.framed) {
                this.framed = true;
                untracked(() => this.fitDevice());
            }

            if (this.pendingRevealFocus && this.isolateAction() && !this.hiddenSelected()) {
                this.pendingRevealFocus = false;
                untracked(() => this.isolateAction()?.nativeElement.focus());
            }
        });
    }
    private createStore() {
        const made = createDiagramStore(deviceDocument(this.state()), { mode: 'controlled' });

        if (made.ok === false) throw Error('Invalid tablet fixture.');

        return made.value;
    }
    view(amount: 0 | 1) {
        this.inspectionViewport = null;
        this.clock.update((s) => ({ ...s, isolated: false }));
        this.clock.transition(amount);
        if (amount) this.fit();
        else this.fitDevice();
    }
    togglePause() {
        if (this.playing()) this.clock.pause();
        else this.clock.resume();
    }
    choose(id: PartId, _event: Event) {
        this.clock.update((s) => inspectPart(s, id));
        this.restoreInspectionViewport();
        this.syncSelection();
        this.feedback.set(
            this.state().selected
                ? this.part(id).name + (this.hiddenSelected() ? ' is hidden. Reveal its layer or clear the selection.' : ' selected. Isolate for a closer inspection, or select it again to clear.')
                : 'Selection cleared. All enabled parts are visible.'
        );
    }
    toggleIsolation() {
        this.clock.update((s) => isolatePart(s, !s.isolated));
        if (!this.state().isolated) this.restoreInspectionViewport();

        this.syncSelection();
        this.feedback.set(this.state().isolated ? 'Part isolated. Show all parts or Clear returns to the device.' : 'All enabled parts are visible.');
    }
    clearSelection(event: Event) {
        if (!this.state().selected) return;

        const id = this.state().selected,
            target = event.target as HTMLElement | null,
            restoreFocus = !!target?.closest('.teardown-inspection, .teardown-part');

        event.stopPropagation();
        this.clock.update((s) => inspectPart(s, null));
        this.restoreInspectionViewport();
        this.syncSelection();
        if (restoreFocus)
            this.outlineActions()
                .find((e) => e.nativeElement.getAttribute('data-part') === id)
                ?.nativeElement.focus();

        this.feedback.set('Selection cleared. All enabled parts are visible.');
    }
    partKeydown(event: KeyboardEvent) {
        if (event.key === 'Escape') this.clearSelection(event);

        event.stopPropagation();
    }
    private syncSelection() {
        const id = this.state().selected,
            visible = id && visiblePart(this.state(), id) ? id : null;

        this.root()
            ?.session()
            .select(visible ? [visible] : []);
        this.root()?.session().focus(visible);
    }
    housing(id: 'front' | 'rear', visible: boolean, event?: Event) {
        const trigger = event?.currentTarget as HTMLElement | null | undefined;

        if (visible && trigger && trigger.ownerDocument.activeElement === trigger) this.pendingRevealFocus = true;

        this.clock.update((s) => ({ ...s, [id]: visible, isolated: !visible && s.selected === id ? false : s.isolated }));
        this.syncSelection();
        if (!this.state().isolated) this.restoreInspectionViewport();

        this.feedback.set(this.part(id).name + (visible ? ' revealed.' : ' hidden. Its identity remains available in the parts outline.'));
    }
    startAssembly() {
        this.inspectionViewport = null;
        this.clock.update((s) => ({ ...s, isolated: false }));
        this.clock.startAssembly();
        this.fit();
    }
    stepAssembly(event: Event) {
        this.clock.stepAssembly();
        const trigger = event.currentTarget as HTMLButtonElement | null;

        if (this.state().step === PARTS.length && trigger && trigger.ownerDocument.activeElement === trigger) this.assembledAction()?.nativeElement.focus();
    }
    reset() {
        this.pendingRevealFocus = false;
        this.inspectionViewport = null;
        this.clock.reset();
        const root = this.root();

        root?.session().select([]);
        root?.session().focus(null);

        this.fitDevice();

        this.feedback.set('Device reset. Housing visible and parts assembled.');
    }
    part(id: unknown) {
        return partById(id) ?? PARTS[0];
    }
    fitPart() {
        const id = this.state().selected,
            session = this.root()?.session();

        if (!id || !session || !this.state().isolated || !visiblePart(this.state(), id)) return;

        this.clock.pause();
        this.inspectionViewport ??= { ...session.getSnapshot().viewport };
        session.configure({ navigationOptions: { ...this.navigation, fitMaxZoom: 16 } });
        session.fit([id], 40);
        session.configure({ navigationOptions: this.navigation });
        this.feedback.set(this.part(id).name + ' enlarged. Show all parts or Clear restores your previous view.');
    }
    private restoreInspectionViewport() {
        const previous = this.inspectionViewport,
            session = this.root()?.session();

        this.inspectionViewport = null;
        if (!previous || !session) return;

        session.zoomAt(previous.zoom);
        const current = session.getSnapshot().viewport;

        session.panBy(previous.x - current.x, previous.y - current.y);
    }
    fit() {
        this.root()?.session().fit(['parts-frame'], 18);
    }
    fitDevice() {
        this.root()?.session().fit(['device-frame'], 24);
    }
}
