import { frequency, numberParam, sequenceNotes, WAVES, type PatchPlan } from '@/doc/diagram/signal-studio/fixture';

export interface SignalFrame {
    wave: string;
    spectrum: number[];
    rms: number;
    peak: number;
    step: number;
    midi: number;
}
export const SILENT_FRAME: SignalFrame = { wave: 'M0 50 H640', spectrum: Array(32).fill(0), rms: 0, peak: 0, step: -1, midi: 0 };

export class StepSchedule {
    next = 0;
    index = 0;
    reset(now: number): void {
        this.next = now + 0.03;
        this.index = 0;
    }
    take(now: number, tempo: number): { time: number; index: number; duration: number }[] {
        const events = [],
            duration = 30 / Math.max(60, Math.min(160, tempo));

        if (this.next < now - 0.1) this.next = now + 0.03;

        while (this.next < now + 0.1) {
            events.push({ time: this.next, index: this.index, duration });
            this.index = (this.index + 1) % 8;
            this.next += duration;
        }

        return events;
    }
}
export class SignalAudio {
    private context?: AudioContext;
    private nodes = new Map<string, AudioNode>();
    private voices: { id: string; oscillator: OscillatorNode; gate: GainNode }[] = [];
    private lfo?: OscillatorNode;
    private analyser?: AnalyserNode;
    private master?: GainNode;
    private filter?: BiquadFilterNode;
    private routes: { source: AudioNode; target: AudioNode | AudioParam }[] = [];
    private timer?: ReturnType<typeof setInterval>;
    private epoch = 0;
    private schedule = new StepSchedule();
    private events: { time: number; index: number; midi: number }[] = [];
    private plan?: PatchPlan;
    private signature = '';
    private running = false;
    constructor(private readonly makeContext: () => AudioContext = () => new AudioContext()) {}
    get active(): boolean {
        return this.running;
    }
    async start(plan: PatchPlan): Promise<boolean> {
        this.stop();
        const epoch = ++this.epoch;
        const context = this.makeContext();

        this.context = context;
        this.plan = plan;

        try {
            await context.resume();
        } catch (error) {
            if (epoch === this.epoch) this.stop();

            throw error;
        }

        if (epoch !== this.epoch || context.state === 'closed') {
            void context.close().catch(() => {});

            return false;
        }

        try {
            this.build(context);
            this.running = true;
            this.schedule.reset(context.currentTime);
            this.apply(this.plan!);
            this.tick();
            this.timer = setInterval(() => this.tick(), 25);

            return true;
        } catch (error) {
            if (epoch === this.epoch) this.stop();

            throw error;
        }
    }

    private build(c: AudioContext): void {
        const input = (key: string) => {
            const n = c.createGain();

            this.nodes.set(key, n);

            return n;
        };

        for (const id of ['osc-a', 'osc-b']) {
            const oscillator = c.createOscillator(),
                gate = c.createGain();

            gate.gain.value = 0;
            oscillator.connect(gate);
            oscillator.start();
            this.voices.push({ id, oscillator, gate });
            this.nodes.set(id + ':audio', gate);
        }

        const mix = input('mixer:audio');

        input('mixer:a').connect(mix);
        input('mixer:b').connect(mix);
        this.filter = c.createBiquadFilter();
        this.filter.type = 'lowpass';
        this.nodes.set('filter:audio-in', this.filter);
        this.nodes.set('filter:audio', this.filter);
        this.lfo = c.createOscillator();
        const depth = input('lfo:cv');

        this.lfo.connect(depth);
        this.lfo.start();
        const echoIn = input('echo:audio-in'),
            echoOut = input('echo:audio'),
            dry = input('echo:dry'),
            wet = input('echo:wet'),
            feedback = input('echo:feedback');
        const delay = c.createDelay(1);

        this.nodes.set('echo:delay', delay);
        echoIn.connect(dry).connect(echoOut);
        echoIn.connect(delay).connect(wet).connect(echoOut);
        delay.connect(feedback).connect(delay);
        const output = input('output:audio-in');

        this.master = c.createGain();
        this.master.gain.value = 0;
        const limiter = c.createDynamicsCompressor();

        limiter.threshold.value = -14;
        limiter.knee.value = 10;
        limiter.ratio.value = 12;
        limiter.attack.value = 0.003;
        limiter.release.value = 0.15;
        this.analyser = c.createAnalyser();
        this.analyser.fftSize = 2048;
        this.analyser.smoothingTimeConstant = 0.75;
        output.connect(limiter).connect(this.master).connect(this.analyser).connect(c.destination);
    }
    apply(plan: PatchPlan): void {
        this.plan = plan;
        const c = this.context;

        if (!c || !this.running || !this.filter || !this.master || !this.lfo) return;

        const signature = JSON.stringify(plan.links) + JSON.stringify(plan.diagnostics);

        if (signature !== this.signature) {
            for (const { source, target } of this.routes) {
                try {
                    if (target instanceof AudioParam) source.disconnect(target);
                    else source.disconnect(target);
                } catch {
                    void 0;
                }
            }

            this.routes = [];
            this.signature = signature;

            if (!plan.diagnostics.length)
                for (const link of plan.links) {
                    if (link.type === 'pitch') continue;

                    const source = this.nodes.get(link.from + ':' + link.out),
                        target = link.to === 'filter' && link.input === 'cv' ? this.filter.frequency : this.nodes.get(link.to + ':' + link.input);

                    if (source && target) {
                        if (target instanceof AudioParam) source.connect(target);
                        else source.connect(target);

                        this.routes.push({ source, target });
                    }
                }
        }

        const smooth = (param: AudioParam, value: number) => param.setTargetAtTime(value, c.currentTime, 0.02);
        const get = (id: string, key: string, fallback: number, min: number, max: number) => numberParam(plan, id, key, fallback, min, max);

        for (const voice of this.voices) {
            const wave = String(plan.data[voice.id]?.['wave']);

            voice.oscillator.type = WAVES.includes(wave) ? (wave as OscillatorType) : 'sine';
            smooth(voice.oscillator.detune, get(voice.id, 'detune', 0, -25, 25));
        }

        const blend = get('mixer', 'blend', 32, 0, 100) / 100;

        smooth((this.nodes.get('mixer:a') as GainNode).gain, 1 - blend);
        smooth((this.nodes.get('mixer:b') as GainNode).gain, blend);
        const cutoff = get('filter', 'cutoff', 2400, 120, 8000);

        smooth(this.filter.frequency, cutoff);
        smooth(this.filter.Q, get('filter', 'resonance', 1.2, 0.1, 8));
        smooth(this.lfo.frequency, get('lfo', 'rate', 0.35, 0.1, 8));
        smooth((this.nodes.get('lfo:cv') as GainNode).gain, (cutoff * get('lfo', 'depth', 22, 0, 80)) / 100);
        smooth((this.nodes.get('echo:delay') as DelayNode).delayTime, get('echo', 'time', 280, 80, 700) / 1000);
        const wet = get('echo', 'wet', 24, 0, 70) / 100;

        smooth((this.nodes.get('echo:dry') as GainNode).gain, 1 - wet);
        smooth((this.nodes.get('echo:wet') as GainNode).gain, wet);
        smooth((this.nodes.get('echo:feedback') as GainNode).gain, get('echo', 'feedback', 28, 0, 65) / 100);
        smooth(this.master.gain, plan.diagnostics.length ? 0 : (get('output', 'volume', 32, 0, 100) / 100) * 0.22);
    }
    private tick(): void {
        const c = this.context,
            plan = this.plan;

        if (!this.running || !c || !plan) return;

        const notes = sequenceNotes(plan);

        for (const event of this.schedule.take(c.currentTime, numberParam(plan, 'sequence', 'tempo', 96, 60, 160))) {
            const midi = notes[event.index];

            this.events.push({ time: event.time, index: event.index, midi });

            for (const voice of this.voices) {
                const sequenced = plan.links.some((l) => l.to === voice.id && l.type === 'pitch');
                const note = sequenced ? midi : 60,
                    gain = voice.gate.gain;

                voice.oscillator.frequency.setValueAtTime(frequency((note || 60) + numberParam(plan, voice.id, 'interval', 0, -12, 24)), event.time);
                gain.cancelScheduledValues(event.time);
                gain.setValueAtTime(0, event.time);
                gain.linearRampToValueAtTime(note ? 0.65 : 0, event.time + 0.012);
                gain.setTargetAtTime(0, event.time + event.duration * 0.62, 0.028);
            }
        }

        this.events = this.events.filter((e) => e.time > c.currentTime - 2);
    }
    sample(): SignalFrame {
        const c = this.context,
            analyser = this.analyser;

        if (!this.running || !c || !analyser) return SILENT_FRAME;

        const values = new Float32Array(analyser.fftSize),
            bins = new Uint8Array(analyser.frequencyBinCount);

        analyser.getFloatTimeDomainData(values);
        analyser.getByteFrequencyData(bins);
        let square = 0,
            peak = 0;

        for (const v of values) {
            square += v * v;
            peak = Math.max(peak, Math.abs(v));
        }

        let start = 0;

        for (let i = 1; i < 700; i++)
            if (values[i - 1] <= 0 && values[i] > 0) {
                start = i;
                break;
            }

        const path = Array.from({ length: 320 }, (_, i) => (i ? 'L' : 'M') + i * 2 + ' ' + Math.max(2, Math.min(98, 50 - values[start + i * 2] * 180)).toFixed(2)).join(' ');
        const spectrum = Array.from({ length: 32 }, (_, i) => {
            const a = Math.floor(2 ** (i / 4)),
                b = Math.min(bins.length, Math.max(a + 1, Math.floor(2 ** ((i + 1) / 4))));
            let peak = 0;

            for (let j = a; j < b; j++) peak = Math.max(peak, bins[j]);

            return (peak / 255) * 90;
        });
        const current = this.events.filter((e) => e.time <= c.currentTime).at(-1);

        return { wave: path, spectrum, rms: Math.sqrt(square / values.length), peak, step: current?.index ?? -1, midi: current?.midi ?? 0 };
    }
    stop(): void {
        ++this.epoch;
        this.running = false;
        if (this.timer !== undefined) clearInterval(this.timer);

        this.timer = undefined;
        const c = this.context;

        this.context = undefined;

        for (const voice of this.voices) {
            try {
                voice.oscillator.stop();
            } catch {
                void 0;
            }
        }

        try {
            this.lfo?.stop();
        } catch {
            void 0;
        }

        this.voices = [];
        this.nodes.clear();
        this.routes = [];
        this.events = [];
        this.signature = '';
        this.analyser = undefined;
        this.master = undefined;
        this.filter = undefined;
        this.lfo = undefined;
        if (c && c.state !== 'closed') void c.close().catch(() => {});
    }
}
