/**
 * Microsoft Project XML (MSPDI) interchange, profile `mspdi-project-2007-plus-1`: `exportGanttMspdi` writes one accepted revision after the
 * caller accepted every nonexact loss; `importGanttMspdi` parses detached UTF-8 XML into a validated, reviewable candidate. Neither
 * fetches anything or touches a store. Binary MPP is not supported. DTDs and external entities are disabled. Pure TypeScript.
 *
 * The mappings follow the interchange page of the contract (identities, project-local dates in an explicit IANA zone, dependencies,
 * calendars, resources and assignments, numbered baselines, custom fields). What the profile cannot carry is reported as a loss with a
 * stable id and an `exact`, `converted`, `opaque`, `omitted` or `blocked` disposition.
 */
import type { GanttArtifact, GanttCustomField, GanttExternalId, GanttImportCandidate, GanttModelInput, GanttMspdiExportOptions, GanttMspdiImportOptions, GanttReadonly, GanttResult, GanttSnapshot } from '@openng/optimus-ui/types/gantt';
import { child, childrenOf, childText, parseXml, type XmlElement } from './io-xml';
import {
    artifact,
    canonicalDuration,
    canonicalWork,
    cloneJson,
    conversionsOf,
    createBounds,
    createCandidate,
    DEFAULT_CONVERSIONS,
    decimalOf,
    failure,
    fileStem,
    formatDecimal,
    formatLocal,
    hex,
    instantMs,
    isValidZone,
    LossLedger,
    loss,
    lossReview,
    parseDecimal,
    quantitySeconds,
    resolveLocal,
    run,
    sha256,
    stableId,
    stop,
    success,
    toInstant,
    utf8,
    xmlEscape,
    type Bounds,
    type Conversions,
    type Loss
} from './io-util';
import { createGanttModel } from './model';

/** The profile identifier of this MSPDI mapping. */
export const GANTT_MSPDI_PROFILE = 'mspdi-project-2007-plus-1';
/** The namespace of the published `mspdi_pj12.xsd`. */
export const MSPDI_NAMESPACE = 'http://schemas.microsoft.com/project/2007';
/** The older namespace; import accepts it with a conversion report. */
export const MSPDI_LEGACY_NAMESPACE = 'http://schemas.microsoft.com/project';
/** Save versions the profile recognizes; later ones need review and unknown ones reject. */
export const MSPDI_SAVE_VERSIONS: readonly number[] = [12, 14, 15, 16];
const EXPORT_SAVE_VERSION = 12;
const SYSTEM = 'mspdi';
const UID_LIMIT = 16;
const NAME_LIMIT = 255;

type Rec = Record<string, unknown>;
type Model = GanttReadonly<Rec>;

/* ------------------------------------------------------------------------------------------------------------------------------------ */
/* Shared pieces                                                                                                                        */
/* ------------------------------------------------------------------------------------------------------------------------------------ */

const mspToIso = (day: number): number => (day === 1 ? 7 : day - 1);
const isoToMsp = (day: number): number => (day === 7 ? 1 : day + 1);

const CONSTRAINT_CODES: readonly string[] = ['asap', 'alap', 'must-start', 'must-finish', 'start-not-before', 'start-not-after', 'finish-not-before', 'finish-not-after'];
const DEPENDENCY_CODES: Readonly<Record<string, number>> = { FF: 0, FS: 1, SF: 2, SS: 3 };
const DEPENDENCY_TYPES: readonly string[] = ['FF', 'FS', 'SF', 'SS'];
const EFFORT_CODES: Readonly<Record<string, number>> = { 'fixed-duration': 1, 'fixed-units': 0, 'fixed-work': 2 };
const EFFORT_MODES: readonly string[] = ['fixed-units', 'fixed-duration', 'fixed-work'];
const RESOURCE_CODES: Readonly<Record<string, number>> = { cost: 2, material: 0, work: 1 };
const RESOURCE_KINDS: readonly string[] = ['material', 'work', 'cost'];
const PAD = (n: number): string => String(n).padStart(2, '0');

/** `PT8H0M0S` from scaled decimal seconds. Fractional seconds are kept. */
export function isoDuration(scaledSeconds: bigint): string {
    const negative = scaledSeconds < 0n;
    const abs = negative ? -scaledSeconds : scaledSeconds;
    const whole = abs / 1_000_000_000n;
    const frac = abs % 1_000_000_000n;
    const hours = whole / 3600n;
    const minutes = (whole % 3600n) / 60n;
    const seconds = whole % 60n;
    const secondText = frac === 0n ? `${seconds}` : `${seconds}.${frac.toString().padStart(9, '0').replace(/0+$/, '')}`;
    return `${negative ? '-' : ''}PT${hours}H${minutes}M${secondText}S`;
}

/** Scaled decimal seconds of an ISO 8601 duration (`PT8H`, `PT1H30M`, `P1DT2H`); null when malformed. A day counts 24 hours. */
export function parseIsoDuration(text: string): bigint | null {
    const match = /^(-)?P(?:(\d+)D)?(?:T(?:(\d+(?:\.\d+)?)H)?(?:(\d+(?:\.\d+)?)M)?(?:(\d+(?:\.\d+)?)S)?)?$/.exec(text.trim());
    if (!match || text.trim() === 'P' || text.trim().endsWith('T')) return null;
    const part = (value: string | undefined, unit: bigint): bigint | null => {
        if (value === undefined) return 0n;
        const scaled = parseDecimal(value);
        return scaled === null ? null : scaled * unit;
    };
    const days = part(match[2], 86_400n);
    const hours = part(match[3], 3600n);
    const minutes = part(match[4], 60n);
    const seconds = part(match[5], 1n);
    if (days === null || hours === null || minutes === null || seconds === null) return null;
    const total = days + hours + minutes + seconds;
    return match[1] ? -total : total;
}

const el = (name: string, value: string | number | undefined): string => (value === undefined || value === '' ? '' : `<${name}>${xmlEscape(String(value))}</${name}>`);
const wrap = (name: string, inner: string): string => (inner === '' ? '' : `<${name}>${inner}</${name}>`);
const bool = (value: boolean): string => (value ? '1' : '0');

/* ------------------------------------------------------------------------------------------------------------------------------------ */
/* Export                                                                                                                               */
/* ------------------------------------------------------------------------------------------------------------------------------------ */

interface ExportContext {
    readonly conversions: Conversions;
    readonly ledger: LossLedger;
    readonly model: Model;
    readonly options: GanttMspdiExportOptions;
    readonly zone: string;
    local(instant: string | undefined, where: string): string | undefined;
}

function secondsOfQuantity(quantity: unknown, conversions: Conversions): bigint | null {
    if (!quantity || typeof quantity !== 'object') return null;
    return quantitySeconds(quantity as never, conversions);
}

function weekXml(week: readonly Rec[], base: boolean): string {
    const byDay = new Map(week.map((entry) => [entry['day'] as number, entry]));
    const out: string[] = [];
    for (let iso = 1; iso <= 7; iso++) {
        const entry = byDay.get(iso);
        if (!entry && !base) continue;
        const shifts = (entry?.['shifts'] as readonly Rec[] | undefined) ?? [];
        out.push(wrap('WeekDay', el('DayType', isoToMsp(iso)) + el('DayWorking', bool(shifts.length > 0)) + workingTimes(shifts)));
    }
    return out.join('');
}

function workingTimes(shifts: readonly Rec[]): string {
    return wrap('WorkingTimes', shifts.map((shift) => wrap('WorkingTime', el('FromTime', shift['start'] as string) + el('ToTime', shift['end'] as string))).join(''));
}

const addDays = (date: string, days: number): string => new Date(Date.parse(`${date}T00:00:00Z`) + days * 86_400_000).toISOString().slice(0, 10);

/** The dates a dates, weekly or yearly rule covers, as a list of single-day ranges; null for an extension rule. */
function expandRule(rule: Rec, cap: number): string[] | null {
    const start = rule['start'] as string;
    const end = rule['end'] as string;
    const days: string[] = [];
    const last = Date.parse(`${end}T00:00:00Z`);
    for (let ms = Date.parse(`${start}T00:00:00Z`), n = 0; ms <= last; ms += 86_400_000, n++) {
        if (n > cap) stop('mspdi-recurrence-too-large', `A calendar exception recurrence expands to more than ${cap} days.`, { path: '$.calendars' });
        const date = new Date(ms);
        if (rule['kind'] === 'dates') days.push(date.toISOString().slice(0, 10));
        else if (rule['kind'] === 'weekly') {
            const iso = date.getUTCDay() === 0 ? 7 : date.getUTCDay();
            const weeks = Math.floor((ms - Date.parse(`${start}T00:00:00Z`)) / (7 * 86_400_000));
            if ((rule['weekdays'] as number[]).includes(iso) && weeks % Math.max(1, rule['intervalWeeks'] as number) === 0) days.push(date.toISOString().slice(0, 10));
        } else if (rule['kind'] === 'yearly') {
            if (date.getUTCMonth() + 1 === rule['month'] && date.getUTCDate() === rule['day']) days.push(date.toISOString().slice(0, 10));
        } else return null;
    }
    return days;
}

function calendarXml(calendar: Rec, uid: number, uids: Map<string, number>, ctx: ExportContext): string {
    const baseId = calendar['baseId'] as string | undefined;
    const week = (calendar['week'] as readonly Rec[]) ?? [];
    const parts: string[] = [weekXml(week, baseId === undefined)];
    if (calendar['zone'] !== ctx.zone) ctx.ledger.add(loss('converted', 'mspdi-calendar-zone', `Calendar times are written in the source zone ${ctx.zone}; MSPDI calendars have no zone.`, `$.calendars[${String(calendar['id'])}].zone`));
    for (const override of (calendar['overrides'] as readonly Rec[]) ?? []) {
        const rule = override['rule'] as Rec;
        const days = expandRule(rule, 4000);
        if (days === null) {
            ctx.ledger.add(loss('omitted', 'mspdi-calendar-extension-rule', 'A calendar exception with an extension rule has no MSPDI equivalent.', `$.calendars[${String(calendar['id'])}].overrides`));
            continue;
        }
        if (rule['kind'] !== 'dates') ctx.ledger.add(loss('converted', 'mspdi-recurrence-expanded', 'Weekly and yearly exception recurrences are written as dated exceptions inside their bounds.', `$.calendars[${String(calendar['id'])}].overrides`));
        if (override['reason']) ctx.ledger.add(loss('converted', 'mspdi-exception-reason', 'Calendar exception reasons have no MSPDI field.', `$.calendars[${String(calendar['id'])}].overrides`));
        if ((override['priority'] as number) > 0) ctx.ledger.add(loss('converted', 'mspdi-exception-priority', 'Calendar exception priorities are written as file order.', `$.calendars[${String(calendar['id'])}].overrides`));
        const shifts = (override['shifts'] as readonly Rec[]) ?? [];
        for (const day of days) parts.push(wrap('WeekDay', el('DayType', 0) + el('DayWorking', bool(shifts.length > 0)) + wrap('TimePeriod', el('FromDate', `${day}T00:00:00`) + el('ToDate', `${day}T23:59:00`)) + workingTimes(shifts)));
    }
    const workweeks = (calendar['workweeks'] as readonly Rec[]) ?? [];
    let workweekXml = '';
    for (const workweek of workweeks) {
        const ww = workweek['week'] as readonly Rec[];
        const changed = ww.some((entry) => JSON.stringify(entry['shifts']) !== JSON.stringify(week.find((w) => w['day'] === entry['day'])?.['shifts'] ?? []));
        if (changed)
            ctx.ledger.add(loss('converted', 'mspdi-workweek-shifts', 'The published WorkWeek schema carries working flags only; changed shift times export inside the work week and need review.', `$.calendars[${String(calendar['id'])}].workweeks`));
        workweekXml += wrap('WorkWeek', wrap('TimePeriod', el('FromDate', `${workweek['start'] as string}T00:00:00`) + el('ToDate', `${workweek['end'] as string}T23:59:00`)) + wrap('WeekDays', weekXml(ww, true)));
    }
    return wrap(
        'Calendar',
        el('UID', uid) +
            el('Name', calendar['name'] as string) +
            el('IsBaseCalendar', bool(baseId === undefined)) +
            el('BaseCalendarUID', baseId === undefined ? undefined : uids.get(baseId)) +
            wrap('WeekDays', parts.join('')) +
            wrap('WorkWeeks', workweekXml)
    );
}

function lagXml(dep: Rec, successor: Rec, tasks: Map<string, Rec>, uids: Map<string, number>, ctx: ExportContext): string {
    const from = dep['from'] as Rec;
    const lag = dep['lag'] as Rec;
    const where = `$.dependencies[${String(dep['id'])}]`;
    let seconds = 0n;
    let format = 7;
    let value = 0;
    if (lag['kind'] === 'duration') {
        const duration = lag['value'] as Rec;
        const basis = (duration['basis'] as string | undefined) === 'elapsed' ? 'elapsed' : 'working';
        const secs = secondsOfQuantity({ ...duration, basis }, ctx.conversions) ?? 0n;
        seconds = secs;
        format = basis === 'elapsed' ? 8 : 7;
        const tenths = (secs * 10n) / (60n * 1_000_000_000n);
        if (tenths * 60n * 1_000_000_000n !== secs * 10n) ctx.ledger.add(loss('converted', 'mspdi-lag-precision', 'MSPDI stores lag in tenths of a minute; finer lag was rounded.', where));
        value = Number(tenths) * (lag['sign'] === -1 ? -1 : 1);
    } else if (lag['kind'] === 'ratio') {
        const ratio = parseDecimal(lag['ratio'] as string) ?? 0n;
        const percent = (ratio * 100n) / 1_000_000_000n;
        ctx.ledger.add(loss('converted', 'mspdi-lag-percent', 'A percentage lag is written in the percent lag format; its base is the predecessor working duration.', where));
        format = 19;
        value = Number(percent) * 100;
        const predecessor = tasks.get(`${from['projectId'] as string}\u0000${from['taskId'] as string}`);
        void predecessor;
    } else {
        ctx.ledger.add(loss('omitted', 'mspdi-lag-extension', 'A dependency lag with an extension has no MSPDI equivalent and was written as zero.', where));
    }
    void seconds;
    const calendar = lag['calendar'] as Rec | undefined;
    if (calendar && calendar['kind'] !== 'successor')
        ctx.ledger.add(loss('converted', `mspdi-lag-calendar:${String(calendar['kind'])}`, `The ${String(calendar['kind'])} lag calendar has no MSPDI field and is read back as the project default.`, where));
    const type = DEPENDENCY_CODES[dep['type'] as string] ?? 1;
    const predecessorUid = uids.get(`${from['projectId'] as string}\u0000${from['taskId'] as string}`);
    void successor;
    return wrap('PredecessorLink', el('PredecessorUID', predecessorUid) + el('Type', type) + el('CrossProject', '0') + el('LinkLag', value) + el('LagFormat', format));
}

function percentOf(ratio: string | undefined, ctx: ExportContext, where: string): number | undefined {
    if (ratio === undefined) return undefined;
    const scaled = parseDecimal(ratio);
    if (scaled === null) return undefined;
    const percent = scaled * 100n;
    const whole = percent / 1_000_000_000n;
    if (percent % 1_000_000_000n !== 0n) ctx.ledger.add(loss('converted', 'mspdi-percent-precision', 'MSPDI completion is an integer percentage; fractional values were rounded.', where));
    const rounded = (percent % 1_000_000_000n) * 2n >= 1_000_000_000n ? whole + 1n : whole;
    return Number(rounded);
}

/**
 * Captures one accepted revision and writes the published field profile after explicit loss acceptance. The result lists each nonexact
 * mapping; without `acceptedLossIds` covering them the call fails with `loss-review-required` diagnostics and writes nothing.
 * No download starts and no desktop fidelity is claimed.
 */
export function exportGanttMspdi(snapshot: GanttReadonly<GanttSnapshot>, options: GanttMspdiExportOptions): Promise<GanttResult<GanttArtifact>> {
    return run(async () => {
        const bounds = createBounds(options);
        bounds.check();
        if (options?.profile !== GANTT_MSPDI_PROFILE) stop('mspdi-profile', `The profile must be ${GANTT_MSPDI_PROFILE}.`, { path: '$.profile' });
        if (options.datePolicy !== 'project-local') stop('mspdi-date-policy', "datePolicy must be 'project-local'.", { path: '$.datePolicy' });
        if (!isValidZone(options.sourceZone)) stop('mspdi-source-zone', 'sourceZone must be an IANA time zone name.', { path: '$.sourceZone' });
        const slots = new Map<string, number>();
        if (!Array.isArray(options.baselineSlots)) stop('mspdi-baseline-slots', 'baselineSlots must map native baseline IDs to slots 0 through 10.', { path: '$.baselineSlots' });
        const used = new Set<number>();
        const model = snapshot.model as unknown as Model;
        const baselines = (model['baselines'] as readonly Rec[]) ?? [];
        for (const entry of options.baselineSlots) {
            if (!Number.isInteger(entry.slot) || entry.slot < 0 || entry.slot > 10) stop('mspdi-baseline-slots', `Baseline slot ${String(entry.slot)} must be an integer from 0 through 10.`, { path: '$.baselineSlots' });
            if (used.has(entry.slot) || slots.has(entry.baselineId)) stop('mspdi-baseline-slots', `Baseline slots and IDs must be unique (${entry.baselineId}, ${entry.slot}).`, { path: '$.baselineSlots' });
            if (!baselines.some((b) => b['id'] === entry.baselineId)) stop('mspdi-baseline-slots', `Baseline ${entry.baselineId} does not exist.`, { path: '$.baselineSlots' });
            used.add(entry.slot);
            slots.set(entry.baselineId, entry.slot);
        }
        const projects = (model['projects'] as readonly Rec[]) ?? [];
        if (projects.length !== 1) stop('mspdi-single-project', `An MSPDI file holds one project; the document has ${projects.length}.`, { path: '$.projects' }, 'unsupported');
        const project = projects[0] as Rec;
        const settings = project['settings'] as Rec;
        const conversions = conversionsOf(settings as never);
        const zone = options.sourceZone;
        const ledger = new LossLedger();
        const where = (path: string): string => path;
        const ctx: ExportContext = {
            conversions,
            ledger,
            local(instant, at): string | undefined {
                if (!instant) return undefined;
                const ms = instantMs(instant);
                if (Number.isNaN(ms)) stop('mspdi-instant-invalid', `${at} is not an instant.`, { path: where(at) });
                return formatLocal(ms, zone);
            },
            model,
            options,
            zone
        };
        if (project['zone'] !== zone) ledger.add(loss('converted', 'mspdi-source-zone', `Dates are written as project-local times in ${zone}; the project zone is ${String(project['zone'])}.`, '$.projects[0].zone'));
        ledger.add(loss('converted', 'mspdi-identities', 'Native string identifiers are written as integer UIDs; stable native IDs are not stored in the file.', '$'));

        // ---- calendars (base calendars first) ----
        const calendars = [...((model['calendars'] as readonly Rec[]) ?? [])];
        const ordered: Rec[] = [];
        const placed = new Set<string>();
        for (let guard = 0; ordered.length < calendars.length && guard <= calendars.length; guard++)
            for (const calendar of calendars) if (!placed.has(calendar['id'] as string) && (calendar['baseId'] === undefined || placed.has(calendar['baseId'] as string))) (ordered.push(calendar), placed.add(calendar['id'] as string));
        const calendarUid = new Map(ordered.map((calendar, i) => [calendar['id'] as string, i + 1]));
        const calendarXmlText = ordered.map((calendar) => calendarXml(calendar, calendarUid.get(calendar['id'] as string) as number, calendarUid, ctx)).join('');

        // ---- tasks in outline order ----
        const allTasks = ((model['tasks'] as readonly Rec[]) ?? []).filter((task) => task['projectId'] === project['id']);
        const byParent = new Map<string, Rec[]>();
        for (const task of allTasks) {
            const key = (task['parentId'] as string | null) ?? '';
            (byParent.get(key) ?? byParent.set(key, []).get(key)!).push(task);
        }
        for (const list of byParent.values()) list.sort((a, b) => (a['order'] as number) - (b['order'] as number));
        const outline: { level: number; number: string; task: Rec }[] = [];
        const walk = (parent: string, level: number, prefix: string): void => {
            (byParent.get(parent) ?? []).forEach((task, index) => {
                const number = prefix ? `${prefix}.${index + 1}` : `${index + 1}`;
                outline.push({ level, number, task });
                walk(task['id'] as string, level + 1, number);
            });
        };
        walk('', 1, '');
        const taskIndex = new Map<string, Rec>(allTasks.map((task) => [`${task['projectId'] as string}\u0000${task['id'] as string}`, task]));
        const taskUid = new Map<string, number>(outline.map((entry, i) => [`${entry.task['projectId'] as string}\u0000${entry.task['id'] as string}`, i + 1]));
        const schedule = snapshot.schedule as unknown as { tasks: readonly Rec[] } | null;
        const scheduled = new Map<string, Rec>((schedule?.tasks ?? []).map((entry) => [`${(entry['task'] as Rec)['projectId'] as string}\u0000${(entry['task'] as Rec)['taskId'] as string}`, entry]));
        const fieldMaps = options.fields ?? [];
        const fieldFor = (key: string): { fieldId: string; field: GanttCustomField } | undefined => fieldMaps.find((entry) => `${entry.field.namespace}:${entry.field.name}` === key && entry.field.owner === 'task');
        const dependencies = ((model['dependencies'] as readonly Rec[]) ?? []).filter((dep) => dep['projectId'] === project['id']);
        for (const dep of dependencies) {
            const from = dep['from'] as Rec;
            const to = dep['to'] as Rec;
            if (from['projectId'] !== project['id'] || to['projectId'] !== project['id'])
                ledger.add(
                    loss('blocked', 'mspdi-cross-project', `Dependency ${String(dep['id'])} links to another project. MSPDI export never fetches or writes linked projects.`, `$.dependencies[${String(dep['id'])}]`, [
                        { id: dep['id'] as string, kind: 'dependency', projectId: dep['projectId'] as string }
                    ])
                );
        }
        const baselineTasks = new Map<string, Map<number, Rec>>();
        for (const baseline of baselines) {
            const slot = slots.get(baseline['id'] as string);
            if (slot === undefined) {
                ledger.add(loss('omitted', `mspdi-baseline-unmapped:${String(baseline['id'])}`, `Baseline "${String(baseline['name'])}" has no slot in baselineSlots and was not written.`, '$.baselines'));
                continue;
            }
            for (const entry of (baseline['tasks'] as readonly Rec[]) ?? []) {
                const ref = entry['task'] as Rec;
                const key = `${ref['projectId'] as string}\u0000${ref['taskId'] as string}`;
                (baselineTasks.get(key) ?? baselineTasks.set(key, new Map()).get(key)!).set(slot, entry);
            }
        }
        if (slots.size) ledger.add(loss('converted', 'mspdi-baseline-identity', 'The native baseline name, capture revision and historical calendar identity have no equivalent in XML.', '$.baselines'));
        let extendedTasks = false;

        const taskXml = outline
            .map(({ level, number, task }) => {
                bounds.check();
                const key = `${task['projectId'] as string}\u0000${task['id'] as string}`;
                const uid = taskUid.get(key) as number;
                const at = `$.tasks[${String(task['id'])}]`;
                const calc = scheduled.get(key);
                const kind = task['kind'] as string;
                if (kind === 'extension') ledger.add(loss('omitted', 'mspdi-extension-task', 'Extension tasks have no MSPDI equivalent.', at));
                const placed = ((task['segments'] as readonly Rec[] | undefined) ?? []).filter((segment) => segment['start'] && segment['finish']);
                if (placed.length > 2) ledger.add(loss('omitted', 'mspdi-splits', 'More than two task segments need explicit assignment time-phased work; the splits are not written.', at));
                else if (placed.length > 0) ledger.add(loss('converted', 'mspdi-splits', 'Task splits are written as Stop and Resume; segment identity, locks and origin are native-only.', at));
                if (task['participation'] === 'crew') ledger.add(loss('converted', 'mspdi-task-policies', 'Crew participation has no exact desktop effort-policy equivalent.', at));
                if (task['placement'] === 'unscheduled') ledger.add(loss('converted', 'mspdi-unscheduled', 'Native explicit unscheduled intent has no exact Project 2007 field; dates remain absent.', at));
                const duration = task['duration'] as Rec | undefined;
                const durationSeconds = kind === 'summary' ? null : secondsOfQuantity(duration, conversions);
                const workSeconds = kind === 'summary' ? null : secondsOfQuantity(task['work'], conversions);
                const constraint = task['constraint'] as Rec;
                const constraintCode = CONSTRAINT_CODES.indexOf(constraint['kind'] as string);
                if (constraint['kind'] === 'extension') ledger.add(loss('omitted', 'mspdi-constraint-extension', 'An extension constraint has no MSPDI equivalent.', at));
                const manual = task['mode'] === 'manual';
                const inactive = task['active'] === false;
                const unplaced = task['placement'] === 'unscheduled';
                if (manual) ledger.add(loss('converted', 'mspdi-manual-mode', 'Manual fields are explicit later desktop mappings outside the Project 2007 XSD.', at));
                if (inactive) ledger.add(loss('converted', 'mspdi-inactive', 'Active is an explicit later desktop mapping outside the Project 2007 XSD.', at));
                const start = unplaced ? undefined : ctx.local((task['start'] as string | undefined) ?? (calc?.['start'] as string | undefined), `${at}.start`);
                const finish = unplaced ? undefined : ctx.local((task['finish'] as string | undefined) ?? (calc?.['finish'] as string | undefined), `${at}.finish`);
                const actuals = task['actuals'] as Rec | undefined;
                const completion = task['completion'] as Rec | undefined;
                const data = (task['data'] as Rec | undefined) ?? {};
                const notes = typeof data['mspdi:notes'] === 'string' ? (data['mspdi:notes'] as string) : undefined;
                const extended = Object.entries(data)
                    .filter(([name]) => name !== 'mspdi:notes')
                    .map(([name, value]) => {
                        const map = fieldFor(name);
                        if (!map) {
                            ledger.add(loss('omitted', `mspdi-custom-field:${name}`, `Custom field ${name} has no entry in options.fields and was not written.`, at));
                            return '';
                        }
                        extendedTasks = true;
                        return wrap('ExtendedAttribute', el('FieldID', map.fieldId) + el('Value', customValueText(value, map.field.valueType, zone)));
                    })
                    .join('');
                const links = dependencies
                    .filter((dep) => (dep['to'] as Rec)['taskId'] === task['id'] && (dep['to'] as Rec)['projectId'] === task['projectId'] && (dep['from'] as Rec)['projectId'] === project['id'])
                    .map((dep) => lagXml(dep, task, taskIndex, taskUid, ctx))
                    .join('');
                const baselineXml = [...(baselineTasks.get(key) ?? new Map<number, Rec>())]
                    .sort((a, b) => a[0] - b[0])
                    .map(([slot, entry]) =>
                        wrap(
                            'Baseline',
                            el('Number', slot) +
                                el('Start', ctx.local(entry['start'] as string | undefined, `${at}.baseline`)) +
                                el('Finish', ctx.local(entry['finish'] as string | undefined, `${at}.baseline`)) +
                                dur('Duration', secondsOfQuantity(entry['duration'], conversions)) +
                                dur('Work', secondsOfQuantity(entry['work'], conversions))
                        )
                    )
                    .join('');
                const percentWhere = `${at}.completion`;
                return wrap(
                    'Task',
                    el('UID', uid) +
                        el('ID', uid) +
                        el('Name', truncate(task['name'] as string, NAME_LIMIT, ledger, `${at}.name`, 'name')) +
                        el('Type', EFFORT_CODES[task['effortMode'] as string] ?? 0) +
                        el('WBS', task['wbs'] as string | undefined) +
                        el('OutlineLevel', level) +
                        el('Priority', task['priority'] as number) +
                        el('Start', start) +
                        el('Finish', finish) +
                        dur('Duration', durationSeconds) +
                        el('DurationFormat', duration?.['basis'] === 'elapsed' ? 8 : 7) +
                        dur('Work', workSeconds) +
                        (placed.length === 2 ? el('Stop', ctx.local(placed[0]?.['finish'] as string, `${at}.segments`)) + el('Resume', ctx.local(placed[1]?.['start'] as string, `${at}.segments`)) : '') +
                        el('Milestone', kind === 'milestone' ? '1' : '0') +
                        el('Summary', kind === 'summary' ? '1' : '0') +
                        el('PercentComplete', percentOf(completion?.['duration'] as string | undefined, ctx, percentWhere)) +
                        el('PercentWorkComplete', percentOf(completion?.['work'] as string | undefined, ctx, percentWhere)) +
                        el('ActualStart', ctx.local(actuals?.['start'] as string | undefined, `${at}.actuals.start`)) +
                        el('ActualFinish', ctx.local(actuals?.['finish'] as string | undefined, `${at}.actuals.finish`)) +
                        dur('ActualDuration', secondsOfQuantity(actuals?.['duration'], conversions)) +
                        dur('ActualWork', secondsOfQuantity(actuals?.['work'], conversions)) +
                        dur('RemainingDuration', secondsOfQuantity(actuals?.['remainingDuration'], conversions)) +
                        dur('RemainingWork', secondsOfQuantity(actuals?.['remainingWork'], conversions)) +
                        el('ConstraintType', constraintCode < 0 ? 0 : constraintCode) +
                        el('CalendarUID', task['calendarId'] === undefined ? -1 : calendarUid.get(task['calendarId'] as string)) +
                        el('ConstraintDate', ctx.local((constraint as Rec)['at'] as string | undefined, `${at}.constraint`)) +
                        el('Deadline', ctx.local(task['deadline'] as string | undefined, `${at}.deadline`)) +
                        el('IgnoreResourceCalendar', task['resourceCalendars'] === 'bypass' ? 1 : 0) +
                        el('Notes', notes) +
                        el('PhysicalPercentComplete', percentOf(completion?.['physical'] as string | undefined, ctx, percentWhere)) +
                        links +
                        extended +
                        baselineXml +
                        (manual ? el('Manual', 1) + el('ManualStart', start) + el('ManualFinish', finish) + dur('ManualDuration', durationSeconds) : '') +
                        (inactive ? el('Active', 0) : '')
                );
            })
            .join('');

        // ---- resources ----
        const resources = ((model['resources'] as readonly Rec[]) ?? []).filter((resource) => {
            const scope = resource['scope'] as Rec;
            return scope['kind'] === 'document' || scope['projectId'] === project['id'];
        });
        const resourceUid = new Map(resources.map((resource, i) => [resource['id'] as string, i + 1]));
        const resourceXml = resources
            .map((resource) => {
                const capacity = resource['capacity'] as Rec | undefined;
                const at = `$.resources[${String(resource['id'])}]`;
                if (resource['extension']) ledger.add(loss('omitted', 'mspdi-resource-extension', 'Resource extension records have no MSPDI equivalent.', at));
                if (resource['kind'] === 'extension') ledger.add(loss('omitted', 'mspdi-resource-extension', 'Extension resources have no MSPDI equivalent.', at));
                if ((resource['rateTableIds'] as unknown[] | undefined)?.length) ledger.add(loss('omitted', 'mspdi-rates', 'Resource rate tables are preservation data and are not written.', at));
                const periods = ((capacity?.['periods'] as readonly Rec[]) ?? [])
                    .map((period) => {
                        const range = period['range'] as Rec;
                        return wrap('AvailabilityPeriod', el('AvailableFrom', ctx.local(range['start'] as string, at)) + el('AvailableTo', ctx.local(range['end'] as string, at)) + el('AvailableUnits', period['units'] as string));
                    })
                    .join('');
                return wrap(
                    'Resource',
                    el('UID', resourceUid.get(resource['id'] as string)) +
                        el('ID', resourceUid.get(resource['id'] as string)) +
                        el('Name', resource['name'] as string) +
                        el('Type', RESOURCE_CODES[resource['kind'] as string] ?? 1) +
                        el('MaterialLabel', resource['materialUnit'] as string | undefined) +
                        el('Group', resource['group'] as string | undefined) +
                        el('MaxUnits', capacity?.['defaultUnits'] as string | undefined) +
                        el('CalendarUID', resource['calendarId'] === undefined ? -1 : calendarUid.get(resource['calendarId'] as string)) +
                        wrap('AvailabilityPeriods', periods)
                );
            })
            .join('');

        // ---- assignments ----
        const assignments = ((model['assignments'] as readonly Rec[]) ?? []).filter((assignment) => assignment['projectId'] === project['id']);
        const baselineAssignments = new Map<string, Map<number, Rec>>();
        for (const baseline of baselines) {
            const slot = slots.get(baseline['id'] as string);
            if (slot === undefined) continue;
            for (const entry of (baseline['assignments'] as readonly Rec[]) ?? []) (baselineAssignments.get(entry['id'] as string) ?? baselineAssignments.set(entry['id'] as string, new Map()).get(entry['id'] as string)!).set(slot, entry);
        }
        let assignmentUid = 0;
        const assignmentXml = assignments
            .map((assignment) => {
                const at = `$.assignments[${String(assignment['id'])}]`;
                const taskRef = assignment['task'] as Rec;
                const resourceRef = assignment['resource'] as Rec;
                const t = taskUid.get(`${taskRef['projectId'] as string}\u0000${taskRef['taskId'] as string}`);
                const r = resourceUid.get(resourceRef['resourceId'] as string);
                if (t === undefined || r === undefined) {
                    ledger.add(loss('omitted', 'mspdi-assignment-unresolved', `Assignment ${String(assignment['id'])} refers to a task or resource outside the file.`, at));
                    return '';
                }
                if (assignment['kind'] === 'extension') ledger.add(loss('omitted', 'mspdi-assignment-extension', 'Extension assignments have no MSPDI equivalent.', at));
                if (assignment['rateSelection']) ledger.add(loss('omitted', 'mspdi-rates', 'Assignment rate selections are preservation data and are not written.', at));
                const contour = assignment['contour'] as Rec;
                const actualPeriods = (assignment['actualPeriods'] as readonly Rec[]) ?? [];
                const series: string[] = [];
                let seriesUid = 1;
                const point = (type: number, range: Rec, work: Rec | undefined): string =>
                    wrap(
                        'TimephasedData',
                        el('Type', type) + el('UID', seriesUid++) + el('Start', ctx.local(range['start'] as string, at)) + el('Finish', ctx.local(range['end'] as string, at)) + el('Unit', 0) + dur('Value', secondsOfQuantity(work, conversions))
                    );
                const actualKeys = new Set(actualPeriods.map((p) => `${(p['range'] as Rec)['start'] as string}|${(p['range'] as Rec)['end'] as string}`));
                for (const period of actualPeriods) series.push(point(2, period['range'] as Rec, period['work'] as Rec));
                if (contour['kind'] === 'work')
                    for (const period of contour['periods'] as readonly Rec[])
                        if (!actualKeys.has(`${(period['range'] as Rec)['start'] as string}|${(period['range'] as Rec)['end'] as string}`)) series.push(point(1, period['range'] as Rec, period['work'] as Rec));
                if (contour['kind'] === 'units') ledger.add(loss('converted', 'mspdi-units-contour', 'A units contour has no work series in this profile and is written as a flat contour; review it.', at));
                if (contour['kind'] === 'extension') ledger.add(loss('omitted', 'mspdi-contour-extension', 'An extension contour has no MSPDI equivalent.', at));
                if ((assignment['materialPeriods'] as unknown[] | undefined)?.length) ledger.add(loss('omitted', 'mspdi-material-periods', 'Material periods need the data workbook or native JSON.', at));
                const material = assignment['material'] as Rec | undefined;
                const baselineXml = [...(baselineAssignments.get(assignment['id'] as string) ?? new Map<number, Rec>())]
                    .sort((a, b) => a[0] - b[0])
                    .map(([slot, entry]) => wrap('Baseline', el('Number', slot) + dur('Work', secondsOfQuantity(entry['work'], conversions))))
                    .join('');
                return wrap(
                    'Assignment',
                    el('UID', ++assignmentUid) +
                        el('TaskUID', t) +
                        el('ResourceUID', r) +
                        dur('ActualWork', secondsOfQuantity(assignment['actualWork'], conversions)) +
                        dur('RemainingWork', secondsOfQuantity(assignment['remainingWork'], conversions)) +
                        el('Units', material ? (material['quantity'] as string) : (assignment['units'] as string | undefined)) +
                        dur('Work', secondsOfQuantity(assignment['work'], conversions)) +
                        baselineXml +
                        series.join('')
                );
            })
            .join('');

        // ---- document-level losses ----
        const nonEmpty = (name: string): boolean => ((model[name] as unknown[] | undefined) ?? []).length > 0;
        if (nonEmpty('scenarios') || nonEmpty('versions')) ledger.add(loss('omitted', 'mspdi-scenarios-versions', 'Scenarios and saved versions need native JSON.', '$.scenarios'));
        if (nonEmpty('levelingDecisions')) ledger.add(loss('omitted', 'mspdi-leveling', 'Leveling provenance needs native JSON.', '$.levelingDecisions'));
        if (nonEmpty('extensions')) ledger.add(loss('omitted', 'mspdi-extension-records', 'Extension records need native JSON.', '$.extensions'));
        if (nonEmpty('rateTables') || nonEmpty('costs'))
            ledger.add(loss('omitted', 'mspdi-rates-costs', 'Native rate and cost IDs, names and accounting provenance have no MSPDI equivalent; recorded costs stay in native JSON or the data workbook.', '$.rateTables'));
        if (nonEmpty('provenance')) ledger.add(loss('omitted', 'mspdi-provenance', 'Provenance records need native JSON.', '$.provenance'));
        if (nonEmpty('customFields'))
            for (const field of (model['customFields'] as readonly Rec[]) ?? [])
                if (!fieldMaps.some((entry) => entry.field.id === field['id']))
                    ledger.add(loss('omitted', `mspdi-custom-field-definition:${String(field['id'])}`, `Custom field ${String(field['namespace'])}:${String(field['name'])} has no entry in options.fields.`, '$.customFields'));
        void extendedTasks;

        const losses = ledger.all;
        const pending = lossReview(losses, options.acceptedLossIds);
        if (pending.length) return failure('invalid', pending);

        const projectUid = truncate(project['businessId'] ? (project['businessId'] as string) : (project['id'] as string), UID_LIMIT, ledger, '$.projects[0].id', 'uid');
        const currency = (model['currency'] as Rec | undefined)?.['currency'] as string | undefined;
        if (currency === undefined) ledger.add(loss('converted', 'mspdi-currency-default', 'The document has no currency; the published schema requires CurrencyCode and USD was written.', '$.currency'));
        const forward = project['direction'] !== 'backward';
        const extendedDefinitions = fieldMaps
            .filter((entry) => entry.field.owner === 'task')
            .map((entry) => wrap('ExtendedAttribute', el('FieldID', entry.fieldId) + el('FieldName', entry.field.name) + el('Alias', `${entry.field.namespace}:${entry.field.name}`)))
            .join('');
        // The final loss list may have grown while writing the project head; review it again so nothing is accepted by accident.
        const finalPending = lossReview(ledger.all, options.acceptedLossIds);
        if (finalPending.length) return failure('invalid', finalPending);
        const head =
            el('SaveVersion', EXPORT_SAVE_VERSION) +
            el('UID', projectUid) +
            el('Name', truncate(project['name'] as string, NAME_LIMIT, ledger, '$.projects[0].name', 'name')) +
            el('ScheduleFromStart', bool(forward)) +
            el('StartDate', ctx.local(forward ? (project['anchor'] as string) : (project['analysisStart'] as string | undefined), '$.projects[0].anchor')) +
            el('FinishDate', forward ? ctx.local((project['target'] as Rec | undefined)?.['at'] as string | undefined, '$.projects[0].target') : ctx.local(project['anchor'] as string, '$.projects[0].anchor')) +
            el('CurrencyDigits', ((model['currency'] as Rec | undefined)?.['fractionDigits'] as number | undefined) ?? 2) +
            el('CurrencyCode', currency ?? 'USD') +
            el('CalendarUID', calendarUid.get(project['calendarId'] as string)) +
            el('MinutesPerDay', Math.round((Number(conversions.hoursPerDay / 1_000_000n) * 60) / 1000)) +
            el('MinutesPerWeek', Math.round((Number(conversions.hoursPerWeek / 1_000_000n) * 60) / 1000)) +
            el('DefaultTaskType', Math.max(0, EFFORT_CODES[((project['settings'] as Rec | undefined)?.['defaultEffortMode'] as string) ?? ''] ?? 0)) +
            el('StatusDate', ctx.local(project['statusDate'] as string | undefined, '$.projects[0].statusDate')) +
            wrap('ExtendedAttributes', extendedDefinitions);
        const xml = `<?xml version="1.0" encoding="UTF-8"?><Project xmlns="${MSPDI_NAMESPACE}">${head}${wrap('Calendars', calendarXmlText)}${wrap('Tasks', taskXml)}${wrap('Resources', resourceXml)}${wrap('Assignments', assignmentXml)}</Project>`;
        const bytes = utf8(xml);
        if (bytes.length > bounds.maxSourceBytes) stop('limit-exceeded', `The output exceeds ${bounds.maxSourceBytes} bytes.`, { path: '$.maxSourceBytes' });
        bounds.progress('Writing XML', 1, 1);
        return success(artifact(snapshot, { bytes, filename: `${fileStem((model['name'] as string) ?? '', 'gantt')}.xml`, losses: ledger.all, mediaType: 'application/xml' }));
    });
}

function dur(name: string, seconds: bigint | null | undefined): string {
    return seconds === null || seconds === undefined ? '' : el(name, isoDuration(seconds));
}

function truncate(text: string, limit: number, ledger: LossLedger, path: string, what: string): string {
    if ([...text].length <= limit) return text;
    ledger.add(loss('converted', `mspdi-${what}-length`, `A value longer than the published ${limit} character limit was shortened.`, path));
    return [...text].slice(0, limit).join('');
}

function customValueText(value: unknown, type: string, zone: string): string {
    if (value === null || value === undefined) return '';
    if (type === 'boolean') return value ? '1' : '0';
    if (type === 'date') return `${String(value)}T00:00:00`;
    if (type === 'instant') {
        const ms = instantMs(String(value));
        return Number.isNaN(ms) ? String(value) : formatLocal(ms, zone);
    }
    if (type === 'json') return JSON.stringify(value);
    return String(value);
}

/* ------------------------------------------------------------------------------------------------------------------------------------ */
/* Import                                                                                                                               */
/* ------------------------------------------------------------------------------------------------------------------------------------ */

const intOf = (element: XmlElement | undefined, name: string): number | undefined => {
    const text = childText(element, name)?.trim();
    if (text === undefined || text === '') return undefined;
    const value = Number(text);
    return Number.isFinite(value) ? value : Number.NaN;
};
const flagOf = (element: XmlElement | undefined, name: string): boolean | null | undefined => {
    const text = childText(element, name)?.trim();
    if (text === undefined || text === '') return undefined;
    if (text === '1' || text === 'true') return true;
    if (text === '0' || text === 'false') return false;
    return null;
};

class ImportContext {
    readonly ledger = new LossLedger();
    readonly idMap: GanttExternalId[] = [];
    readonly fileId: string;
    private readonly target = new Map<string, string>();
    constructor(
        readonly options: GanttMspdiImportOptions,
        fileId: string,
        readonly bounds: Bounds
    ) {
        this.fileId = fileId;
        for (const entry of options.target?.externalIds ?? []) if (entry.system === SYSTEM && entry.fileId === fileId) this.target.set(this.key(entry.entity, entry.externalId.kind, entry.externalId.value, entry.projectId), entry.localId);
    }
    private key(entity: string, kind: string, value: string, projectId?: string): string {
        return `${entity}|${kind}|${value}|${projectId ?? ''}`;
    }
    /** The local id of an external entity: a target mapping wins, otherwise a SHA-256 identity. Records the mapping. */
    id(entity: GanttExternalId['entity'], kind: 'string' | 'integer', value: string, projectId?: string): string {
        const mapped = this.target.get(this.key(entity, kind, value, projectId));
        const localId = mapped ?? stableId(entity, this.fileId, projectId ?? '', value);
        this.idMap.push({ entity, externalId: { kind, value }, fileId: this.fileId, localId, ...(projectId === undefined ? {} : { projectId }), system: SYSTEM });
        return localId;
    }
    local(text: string | undefined, where: string, uid?: string): string | undefined {
        if (text === undefined || text.trim() === '') return undefined;
        const resolved = resolveLocal(text, this.options.sourceZone);
        if (resolved.ok === false)
            stop(
                'mspdi-date-invalid',
                `${where}${uid ? ` (UID ${uid})` : ''}: ${resolved.reason === 'invalid' ? `"${text}" is not a local date and time` : resolved.reason === 'ambiguous' ? `"${text}" is ambiguous in ${this.options.sourceZone}` : `"${text}" does not exist in ${this.options.sourceZone}`}.`,
                {
                    category: 'format',
                    path: where,
                    recoveries: [{ action: 'edit', id: 'source-zone', label: 'Choose the zone the file was saved in' }]
                }
            );
        return toInstant(resolved.ms);
    }
    duration(text: string | undefined, where: string, basis: 'working' | 'elapsed' = 'working'): ReturnType<typeof canonicalDuration> | undefined {
        if (text === undefined || text.trim() === '') return undefined;
        const seconds = parseIsoDuration(text);
        if (seconds === null || seconds < 0n) stop('mspdi-duration-invalid', `${where}: "${text}" is not an ISO 8601 duration.`, { category: 'format', path: where });
        return canonicalDuration(seconds, basis);
    }
    work(text: string | undefined, where: string): ReturnType<typeof canonicalWork> | undefined {
        if (text === undefined || text.trim() === '') return undefined;
        const seconds = parseIsoDuration(text);
        if (seconds === null || seconds < 0n) stop('mspdi-duration-invalid', `${where}: "${text}" is not an ISO 8601 duration.`, { category: 'format', path: where });
        return canonicalWork(seconds);
    }
}

const isZeroDuration = (text: string | undefined): boolean => text === undefined || (parseIsoDuration(text) ?? 1n) === 0n;

function readWeek(weekDays: readonly XmlElement[], ctx: ImportContext, where: string): { exceptions: Rec[]; week: Rec[] } {
    const week: Rec[] = [];
    const exceptions: Rec[] = [];
    for (const weekDay of weekDays) {
        const type = intOf(weekDay, 'DayType');
        const working = flagOf(weekDay, 'DayWorking');
        if (type === undefined || Number.isNaN(type) || type < 0 || type > 7 || working === null) stop('mspdi-calendar-invalid', `${where}: a WeekDay has an invalid DayType or DayWorking.`, { category: 'format', path: where });
        const shifts = childrenOf(child(weekDay, 'WorkingTimes'), 'WorkingTime')
            .map((time) => {
                const from = childText(time, 'FromTime')?.trim();
                const to = childText(time, 'ToTime')?.trim();
                if (!from || !to) return null;
                const start = clock(from);
                const end = clock(to);
                if (!start || !end) stop('mspdi-calendar-invalid', `${where}: a WorkingTime has an invalid FromTime or ToTime.`, { category: 'format', path: where });
                return { end, endDay: end <= start ? 1 : 0, start };
            })
            .filter((shift): shift is { end: string; endDay: 1 | 0; start: string } => shift !== null);
        const used = working === false ? [] : shifts;
        if (type === 0) {
            const period = child(weekDay, 'TimePeriod');
            const from = childText(period, 'FromDate')?.slice(0, 10);
            const to = childText(period, 'ToDate')?.slice(0, 10);
            if (!from || !to) {
                ctx.ledger.add(loss('opaque', 'mspdi-exception-undated', 'A calendar exception without a date range was kept as provenance only.', where));
                continue;
            }
            exceptions.push({ reason: childText(weekDay, 'Name') ?? 'Imported exception', rule: { end: to, kind: 'dates', start: from }, shifts: used });
        } else week.push({ day: mspToIso(type), shifts: used });
    }
    return { exceptions, week };
}

function clock(text: string): string | null {
    const match = /^(\d{2}):(\d{2})(?::(\d{2}))?$/.exec(text);
    return match ? `${match[1]}:${match[2]}:${match[3] ?? '00'}` : null;
}

function customValue(text: string, type: string, ctx: ImportContext, where: string): unknown {
    switch (type) {
        case 'text':
            return text;
        case 'decimal': {
            const scaled = parseDecimal(text.trim());
            return scaled === null ? stop('mspdi-field-invalid', `${where}: "${text}" is not a decimal.`, { category: 'format', path: where }) : formatDecimal(scaled);
        }
        case 'boolean':
            return text.trim() === '1' || text.trim().toLowerCase() === 'true';
        case 'date':
            return text.trim().slice(0, 10);
        case 'instant':
            return ctx.local(text.trim(), where);
        default:
            return text;
    }
}

/**
 * Parses detached UTF-8 MSPDI into a validated, reviewable candidate. Never fetches linked projects or mutates a store; binary MPP is
 * `format-unsupported`. Each dropped or converted piece is a loss with a stable id; blocked losses cannot be waived.
 */
export function importGanttMspdi(bytes: Uint8Array, options: GanttMspdiImportOptions): Promise<GanttResult<GanttImportCandidate>> {
    return run(async () => {
        const bounds = createBounds(options);
        bounds.check();
        if (options?.profile !== GANTT_MSPDI_PROFILE) stop('mspdi-profile', `The profile must be ${GANTT_MSPDI_PROFILE}.`, { path: '$.profile' });
        if (options.datePolicy !== 'project-local') stop('mspdi-date-policy', "datePolicy must be 'project-local'.", { path: '$.datePolicy' });
        if (!isValidZone(options.sourceZone)) stop('mspdi-source-zone', 'sourceZone must be an IANA time zone name.', { path: '$.sourceZone' });
        if (!(bytes instanceof Uint8Array)) stop('mspdi-source-invalid', 'The source must be bytes.');
        if (bytes.length > bounds.maxSourceBytes) stop('limit-exceeded', `The file is ${bytes.length} bytes; maxSourceBytes is ${bounds.maxSourceBytes}.`, { path: '$.maxSourceBytes' });
        if (bytes.length >= 8 && bytes[0] === 0xd0 && bytes[1] === 0xcf && bytes[2] === 0x11 && bytes[3] === 0xe0)
            stop('format-unsupported', 'Binary Microsoft Project (MPP) files are not supported. Save the plan as Microsoft Project XML (MSPDI).', { path: '$' }, 'unsupported');
        let text: string;
        try {
            text = new TextDecoder('utf-8', { fatal: true }).decode(bytes);
        } catch {
            return stop('mspdi-encoding', 'The file is not valid UTF-8.', { category: 'format', path: '$' });
        }
        const root = parseXml(text, bounds);
        if (root.name !== 'Project') stop('format-unsupported', `The root element is <${root.name}>, not <Project>.`, { path: '$' }, 'unsupported');
        const fileId = options.sourceId ?? `file-${hex(sha256(bytes)).slice(0, 16)}`;
        const ctx = new ImportContext(options, fileId, bounds);
        const ledger = ctx.ledger;
        const losses = ledger;
        if (root.ns === MSPDI_LEGACY_NAMESPACE) losses.add(loss('converted', 'mspdi-legacy-namespace', `The file uses the older ${MSPDI_LEGACY_NAMESPACE} namespace; it was read with the 2007 field profile.`, '$'));
        else if (root.ns !== MSPDI_NAMESPACE) stop('format-unsupported', `The namespace "${root.ns}" is not a Microsoft Project namespace.`, { path: '$' }, 'unsupported');
        const saveVersion = intOf(root, 'SaveVersion');
        if (saveVersion === undefined) stop('mspdi-version-missing', 'SaveVersion is required.', { category: 'format', path: '$.SaveVersion' });
        if (!Number.isInteger(saveVersion)) stop('mspdi-version-unknown', 'SaveVersion is not a number.', { category: 'format', path: '$.SaveVersion' });
        if (!MSPDI_SAVE_VERSIONS.includes(saveVersion)) {
            if (saveVersion > 16) losses.add(loss('converted', 'mspdi-version-later', `SaveVersion ${saveVersion} is later than this profile (12, 14, 15 and 16). Review the import against the field profile.`, '$.SaveVersion'));
            else stop('mspdi-version-unknown', `SaveVersion ${saveVersion} is not recognized. Recognized versions are ${MSPDI_SAVE_VERSIONS.join(', ')}.`, { category: 'format', path: '$.SaveVersion' }, 'unsupported');
        }
        const currency = childText(root, 'CurrencyCode')?.trim();
        if (!currency) stop('mspdi-currency-missing', 'CurrencyCode is required by the published schema.', { category: 'format', path: '$.CurrencyCode' });
        const projectUid = childText(root, 'UID')?.trim();
        if (!projectUid) stop('mspdi-uid-missing', 'The project UID is required.', { category: 'format', path: '$.UID' });
        const zone = options.sourceZone;
        const projectName = childText(root, 'Name')?.trim() || projectUid;
        if ([...projectUid].length > UID_LIMIT) losses.add(loss('converted', 'mspdi-uid-length', `The project UID is longer than the published ${UID_LIMIT} characters.`, '$.UID'));
        if ([...projectName].length > NAME_LIMIT) losses.add(loss('converted', 'mspdi-name-length', `The project Name is longer than the published ${NAME_LIMIT} characters.`, '$.Name'));
        const projectId = ctx.id('project', 'string', projectUid);
        const documentId = options.target?.documentId ?? stableId('doc', fileId, projectUid);

        // ---- project settings ----
        const minutesPerDay = intOf(root, 'MinutesPerDay');
        const minutesPerWeek = intOf(root, 'MinutesPerWeek');
        const settings: Rec = {};
        if (minutesPerDay !== undefined && minutesPerDay > 0) settings['hoursPerDay'] = formatDecimal((decimalOf(minutesPerDay) * 1_000_000_000n) / 60_000_000_000n);
        if (minutesPerWeek !== undefined && minutesPerWeek > 0) settings['hoursPerWeek'] = formatDecimal((decimalOf(minutesPerWeek) * 1_000_000_000n) / 60_000_000_000n);
        const defaultType = intOf(root, 'DefaultTaskType');
        if (defaultType !== undefined && EFFORT_MODES[defaultType]) settings['defaultEffortMode'] = EFFORT_MODES[defaultType];
        const daysPerMonth = intOf(root, 'DaysPerMonth');
        if (daysPerMonth !== undefined && daysPerMonth > 0 && settings['hoursPerDay']) settings['hoursPerMonth'] = formatDecimal((decimalOf(daysPerMonth) * (parseDecimal(settings['hoursPerDay'] as string) as bigint)) / 1_000_000_000n);
        const conversions = conversionsOf(settings as never) ?? DEFAULT_CONVERSIONS;
        void conversions;
        const forward = flagOf(root, 'ScheduleFromStart') !== false;
        const startDate = ctx.local(childText(root, 'StartDate'), '$.StartDate');
        const finishDate = ctx.local(childText(root, 'FinishDate'), '$.FinishDate');
        const anchor = forward ? startDate : (finishDate ?? startDate);
        if (!anchor) stop('mspdi-anchor-missing', forward ? 'StartDate is required to anchor a forward schedule.' : 'FinishDate is required to anchor a backward schedule.', { category: 'format', path: forward ? '$.StartDate' : '$.FinishDate' });
        const statusDate = ctx.local(childText(root, 'StatusDate'), '$.StatusDate');
        if (child(root, 'FYStartDate') || child(root, 'CriticalSlackLimit')) ledger.add(loss('omitted', 'mspdi-project-options', 'Fiscal year and critical slack options have no native equivalent.', '$'));

        // ---- calendars ----
        const calendarElements = childrenOf(child(root, 'Calendars'), 'Calendar');
        const calendarIds = new Map<string, string>();
        for (const calendar of calendarElements) {
            const uid = childText(calendar, 'UID')?.trim();
            if (!uid || !/^\d+$/.test(uid)) stop('mspdi-calendar-invalid', 'A calendar needs an integer UID.', { category: 'format', path: '$.Calendars' });
            calendarIds.set(uid, ctx.id('calendar', 'integer', uid, projectId));
        }
        const calendars: Rec[] = [];
        for (const calendar of calendarElements) {
            bounds.check();
            const uid = childText(calendar, 'UID')!.trim();
            const where = `$.Calendars[${uid}]`;
            const { exceptions, week } = readWeek(childrenOf(child(calendar, 'WeekDays'), 'WeekDay'), ctx, where);
            for (const recurring of childrenOf(child(calendar, 'Exceptions'), 'Exception')) {
                if (childText(recurring, 'Type') === undefined) {
                    const period = child(recurring, 'TimePeriod');
                    const from = childText(period, 'FromDate')?.slice(0, 10);
                    const to = childText(period, 'ToDate')?.slice(0, 10);
                    if (from && to) {
                        const shifts =
                            flagOf(recurring, 'DayWorking') === false
                                ? []
                                : childrenOf(child(recurring, 'WorkingTimes'), 'WorkingTime').map((time) => ({
                                      end: clock(childText(time, 'ToTime') ?? '') ?? '00:00:00',
                                      endDay: (clock(childText(time, 'ToTime') ?? '') ?? '00:00:00') <= (clock(childText(time, 'FromTime') ?? '') ?? '00:00:00') ? 1 : 0,
                                      start: clock(childText(time, 'FromTime') ?? '') ?? '00:00:00'
                                  }));
                        exceptions.push({ reason: childText(recurring, 'Name') ?? 'Imported exception', rule: { end: to, kind: 'dates', start: from }, shifts });
                        continue;
                    }
                }
                ledger.add(loss('opaque', `mspdi-exception-recurrence:${uid}`, `A recurring calendar exception of "${childText(calendar, 'Name') ?? uid}" is kept as provenance only; its recurrence is not interpreted.`, where));
            }
            const workweeks: Rec[] = childrenOf(child(calendar, 'WorkWeeks'), 'WorkWeek').flatMap((entry, i) => {
                const period = child(entry, 'TimePeriod');
                const from = childText(period, 'FromDate')?.slice(0, 10);
                const to = childText(period, 'ToDate')?.slice(0, 10);
                if (!from || !to) return [];
                const parsed = readWeek(childrenOf(child(entry, 'WeekDays'), 'WeekDay'), ctx, `${where}.WorkWeeks[${i}]`);
                return [{ end: to, id: stableId('workweek', fileId, uid, String(i)), priority: i + 1, start: from, week: parsed.week }];
            });
            const baseUid = childText(calendar, 'BaseCalendarUID')?.trim();
            const isBase = flagOf(calendar, 'IsBaseCalendar');
            const base = !isBase && baseUid && baseUid !== uid ? calendarIds.get(baseUid) : undefined;
            if (baseUid && !calendarIds.has(baseUid) && !isBase) stop('mspdi-calendar-invalid', `${where}: BaseCalendarUID ${baseUid} does not exist.`, { category: 'format', path: where });
            calendars.push({
                ...(base ? { baseId: base } : {}),
                id: calendarIds.get(uid),
                name: childText(calendar, 'Name')?.trim() || `Calendar ${uid}`,
                overrides: exceptions.map((exception, i) => ({ id: stableId('exception', fileId, uid, String(i)), priority: i + 1, ...exception })),
                week,
                workweeks,
                zone
            });
        }

        // ---- resources ----
        const resourceElements = childrenOf(child(root, 'Resources'), 'Resource').filter((r) => (childText(r, 'UID')?.trim() ?? '') !== '0' && flagOf(r, 'IsNull') !== true);
        const resourceIds = new Map<string, string>();
        const resourceKinds = new Map<string, string>();
        const resourceUnits = new Map<string, string | undefined>();
        const resources: Rec[] = resourceElements.map((resource) => {
            const uid = childText(resource, 'UID')?.trim();
            if (!uid || !/^\d+$/.test(uid)) stop('mspdi-resource-invalid', 'A resource needs an integer UID.', { category: 'format', path: '$.Resources' });
            const kind = RESOURCE_KINDS[intOf(resource, 'Type') ?? 1] ?? stop('mspdi-resource-invalid', `Resource ${uid} has an unknown Type.`, { category: 'format', path: `$.Resources[${uid}]` });
            const id = ctx.id('resource', 'integer', uid, projectId);
            resourceIds.set(uid, id);
            resourceKinds.set(uid, kind);
            const label = childText(resource, 'MaterialLabel')?.trim();
            resourceUnits.set(uid, label);
            const maxUnits = childText(resource, 'MaxUnits')?.trim();
            const units = maxUnits ? parseDecimal(maxUnits) : null;
            if (maxUnits && units === null) stop('mspdi-resource-invalid', `Resource ${uid} has an invalid MaxUnits.`, { category: 'format', path: `$.Resources[${uid}]` });
            const calendarUid = childText(resource, 'CalendarUID')?.trim();
            const periods = childrenOf(child(resource, 'AvailabilityPeriods'), 'AvailabilityPeriod').map((period) => {
                const from = ctx.local(childText(period, 'AvailableFrom'), `$.Resources[${uid}].AvailabilityPeriods`);
                const to = ctx.local(childText(period, 'AvailableTo'), `$.Resources[${uid}].AvailabilityPeriods`);
                const value = parseDecimal(childText(period, 'AvailableUnits')?.trim() ?? '');
                if (!from || !to || value === null) stop('mspdi-resource-invalid', `Resource ${uid} has an invalid availability period.`, { category: 'format', path: `$.Resources[${uid}]` });
                return { range: { end: to, start: from }, units: formatDecimal(value) };
            });
            if (child(resource, 'Rates') || child(resource, 'Cost') || child(resource, 'CostPerUse')) ledger.add(loss('omitted', 'mspdi-rates', 'Resource rates and costs are preservation data this profile does not read.', `$.Resources[${uid}]`));
            return {
                ...(calendarUid && calendarIds.has(calendarUid) ? { calendarId: calendarIds.get(calendarUid) } : {}),
                capacity: { defaultUnits: units === null ? '1' : formatDecimal(units), periods },
                ...(childText(resource, 'Group')?.trim() ? { group: childText(resource, 'Group')!.trim() } : {}),
                id,
                kind,
                ...(kind === 'material' && label ? { materialUnit: label } : {}),
                name: childText(resource, 'Name')?.trim() || `Resource ${uid}`,
                scope: { kind: 'project', projectId },
                zone
            };
        });

        // ---- custom fields ----
        const fields = options.fields ?? [];
        const customFields: GanttCustomField[] = fields.map((entry) => cloneJson(entry.field));
        const fieldById = new Map(fields.map((entry) => [entry.fieldId, entry.field]));
        const readExtended = (owner: XmlElement, where: string): Record<string, unknown> => {
            const data: Record<string, unknown> = {};
            for (const attribute of childrenOf(owner, 'ExtendedAttribute')) {
                const id = childText(attribute, 'FieldID')?.trim() ?? '';
                const field = fieldById.get(id);
                if (!field) {
                    ledger.add(loss('omitted', `mspdi-custom-field:${id}`, `Extended attribute ${id} has no entry in options.fields and was not imported.`, where));
                    continue;
                }
                data[`${field.namespace}:${field.name}`] = customValue(childText(attribute, 'Value') ?? '', field.valueType, ctx, where);
            }
            return data;
        };

        // ---- tasks ----
        const taskElements = childrenOf(child(root, 'Tasks'), 'Task').filter((task) => (childText(task, 'UID')?.trim() ?? '') !== '0' && flagOf(task, 'IsNull') !== true);
        if (taskElements.length > bounds.maxRecords) stop('limit-exceeded', `The file has ${taskElements.length} tasks; the limit is ${bounds.maxRecords}.`, { path: '$.maxRecords' });
        const taskIds = new Map<string, string>();
        for (const task of taskElements) {
            const uid = childText(task, 'UID')?.trim();
            if (!uid || !/^\d+$/.test(uid)) stop('mspdi-task-invalid', 'A task needs an integer UID.', { category: 'format', path: '$.Tasks' });
            if (taskIds.has(uid)) stop('mspdi-task-invalid', `Task UID ${uid} is repeated.`, { category: 'format', path: `$.Tasks[${uid}]` });
            taskIds.set(uid, ctx.id('task', 'integer', uid, projectId));
        }
        const tasks: Rec[] = [];
        const dependencies: Rec[] = [];
        const parentStack: { id: string; level: number }[] = [];
        const orders = new Map<string, number>();
        const baselineSources = new Map<number, { assignments: Rec[]; tasks: Rec[] }>();
        const notesUsed = { value: false };
        let recalculated = false;
        taskElements.forEach((element, index) => {
            if ((index & 0xff) === 0) bounds.check();
            const uid = childText(element, 'UID')!.trim();
            const where = `$.Tasks[${uid}]`;
            const id = taskIds.get(uid) as string;
            const level = intOf(element, 'OutlineLevel') ?? 1;
            if (!Number.isInteger(level) || level < 1) stop('mspdi-task-invalid', `${where}: OutlineLevel must be a positive integer.`, { category: 'format', path: where });
            while (parentStack.length && (parentStack[parentStack.length - 1] as { level: number }).level >= level) parentStack.pop();
            if (level > 1 && parentStack.length === 0) stop('mspdi-task-invalid', `${where}: OutlineLevel ${level} has no parent task.`, { category: 'format', path: where });
            const parentId = parentStack.length ? (parentStack[parentStack.length - 1] as { id: string }).id : null;
            const order = orders.get(parentId ?? '') ?? 0;
            orders.set(parentId ?? '', order + 1);
            parentStack.push({ id, level });
            const summary = flagOf(element, 'Summary') === true;
            const milestone = flagOf(element, 'Milestone') === true;
            const manualFlag = flagOf(element, 'Manual');
            const activeFlag = flagOf(element, 'Active');
            if (manualFlag === null) ledger.add(loss('blocked', `mspdi-mode:${uid}`, `Task ${uid} has an unknown Manual value; the task mode cannot be determined.`, where, [{ id, kind: 'task', projectId }]));
            if (activeFlag === null) ledger.add(loss('blocked', `mspdi-inactive:${uid}`, `Task ${uid} has an unknown Active value; the inactive state cannot be determined.`, where, [{ id, kind: 'task', projectId }]));
            const manual = manualFlag === true;
            const typeCode = intOf(element, 'Type');
            const constraintCode = intOf(element, 'ConstraintType') ?? 0;
            if (!Number.isInteger(constraintCode) || constraintCode < 0 || constraintCode > 7) stop('mspdi-task-invalid', `${where}: ConstraintType ${String(constraintCode)} is not supported.`, { category: 'format', path: where });
            const constraintKind = CONSTRAINT_CODES[constraintCode] as string;
            const constraintDate = ctx.local(childText(element, 'ConstraintDate'), `${where}.ConstraintDate`, uid);
            if (constraintCode >= 2 && !constraintDate) stop('mspdi-task-invalid', `${where}: ConstraintType ${constraintCode} needs a ConstraintDate.`, { category: 'format', path: where });
            const record: Rec = {
                active: activeFlag !== false,
                constraint: constraintCode >= 2 ? { at: constraintDate, kind: constraintKind } : { kind: constraintKind },
                effortMode: typeCode !== undefined && EFFORT_MODES[typeCode] ? EFFORT_MODES[typeCode] : undefined,
                id,
                kind: summary ? 'summary' : milestone ? 'milestone' : 'task',
                mode: manual ? 'manual' : 'auto',
                name: childText(element, 'Name')?.trim() || `Task ${uid}`,
                order,
                parentId,
                priority: intOf(element, 'Priority') ?? 500,
                projectId
            };
            if (record['effortMode'] === undefined) delete record['effortMode'];
            if (flagOf(element, 'IgnoreResourceCalendar') === true) record['resourceCalendars'] = 'bypass';
            const wbs = childText(element, 'WBS')?.trim();
            if (wbs) record['wbs'] = wbs;
            const calendarUid = childText(element, 'CalendarUID')?.trim();
            if (calendarUid && calendarUid !== '-1' && calendarIds.has(calendarUid)) record['calendarId'] = calendarIds.get(calendarUid);
            const durationFormat = intOf(element, 'DurationFormat') ?? 7;
            const elapsedFormat = [4, 6, 8, 10, 12, 20, 36, 38, 40, 42, 44, 52].includes(durationFormat);
            if (!summary && !milestone) {
                if (![3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 19, 20, 21, 35, 36, 37, 38, 39, 40, 41, 42, 43, 44, 51, 52, 53].includes(durationFormat))
                    stop('mspdi-task-invalid', `${where}: DurationFormat ${String(durationFormat)} is not a known duration format.`, { category: 'format', path: where });
                const duration = ctx.duration(childText(element, 'Duration'), `${where}.Duration`, elapsedFormat ? 'elapsed' : 'working');
                if (duration) record['duration'] = duration;
                const work = ctx.work(childText(element, 'Work'), `${where}.Work`);
                if (work && !isZeroDuration(childText(element, 'Work'))) record['work'] = work;
            }
            if (manual) {
                const start = ctx.local(childText(element, 'ManualStart') ?? childText(element, 'Start'), `${where}.ManualStart`, uid);
                const finish = ctx.local(childText(element, 'ManualFinish') ?? childText(element, 'Finish'), `${where}.ManualFinish`, uid);
                if (start) record['start'] = start;
                if (finish) record['finish'] = finish;
                const manualDuration = ctx.duration(childText(element, 'ManualDuration'), `${where}.ManualDuration`, elapsedFormat ? 'elapsed' : 'working');
                if (manualDuration && !summary) record['duration'] = manualDuration;
            } else if ((childText(element, 'Start') || childText(element, 'Finish')) && !summary) recalculated = true;
            const deadline = ctx.local(childText(element, 'Deadline'), `${where}.Deadline`, uid);
            if (deadline) record['deadline'] = deadline;
            const percent = (name: string): string | undefined => {
                const value = intOf(element, name);
                if (value === undefined || value === 0) return undefined;
                if (!Number.isInteger(value) || value < 0 || value > 100) stop('mspdi-task-invalid', `${where}: ${name} must be an integer percentage from 0 to 100.`, { category: 'format', path: where });
                return formatDecimal((decimalOf(value) * 1_000_000_000n) / 100_000_000_000n);
            };
            const completion: Rec = {};
            const dur = percent('PercentComplete');
            const wrk = percent('PercentWorkComplete');
            const phys = percent('PhysicalPercentComplete');
            if (dur) completion['duration'] = dur;
            if (wrk) completion['work'] = wrk;
            if (phys) completion['physical'] = phys;
            if (Object.keys(completion).length) record['completion'] = completion;
            const actualStart = ctx.local(childText(element, 'ActualStart'), `${where}.ActualStart`, uid);
            const hasActual = actualStart !== undefined || !isZeroDuration(childText(element, 'ActualDuration')) || !isZeroDuration(childText(element, 'ActualWork'));
            if (hasActual) {
                const actuals: Rec = { segments: [] };
                if (actualStart) actuals['start'] = actualStart;
                const actualFinish = ctx.local(childText(element, 'ActualFinish'), `${where}.ActualFinish`, uid);
                if (actualFinish) actuals['finish'] = actualFinish;
                const actualDuration = ctx.duration(childText(element, 'ActualDuration'), `${where}.ActualDuration`);
                if (actualDuration) actuals['duration'] = actualDuration;
                const actualWork = ctx.work(childText(element, 'ActualWork'), `${where}.ActualWork`);
                if (actualWork) actuals['work'] = actualWork;
                const remainingDuration = ctx.duration(childText(element, 'RemainingDuration'), `${where}.RemainingDuration`);
                if (remainingDuration) actuals['remainingDuration'] = remainingDuration;
                const remainingWork = ctx.work(childText(element, 'RemainingWork'), `${where}.RemainingWork`);
                if (remainingWork) actuals['remainingWork'] = remainingWork;
                record['actuals'] = actuals;
            }
            if (childText(element, 'Stop') || childText(element, 'Resume'))
                ledger.add(loss('opaque', `mspdi-split:${uid}`, `Task ${uid} has Stop and Resume dates; the split is kept as provenance only in this profile.`, where, [{ id, kind: 'task', projectId }]));
            const data = readExtended(element, where);
            const notes = childText(element, 'Notes');
            if (notes?.trim()) {
                data['mspdi:notes'] = notes;
                notesUsed.value = true;
            }
            if (Object.keys(data).length) record['data'] = data;
            tasks.push(record);

            // predecessor links
            for (const link of childrenOf(element, 'PredecessorLink')) {
                const predecessorUid = childText(link, 'PredecessorUID')?.trim();
                const linkWhere = `${where}.PredecessorLink[${predecessorUid ?? '?'}]`;
                if (!predecessorUid || !/^\d+$/.test(predecessorUid)) stop('mspdi-dependency-invalid', `${linkWhere}: PredecessorUID must be an integer.`, { category: 'format', path: linkWhere });
                if (flagOf(link, 'CrossProject') === true || child(link, 'CrossProjectName')) {
                    ledger.add(loss('blocked', `mspdi-cross-project:${uid}:${predecessorUid}`, `Task ${uid} links to a task in another project. No linked project is fetched.`, linkWhere, [{ id, kind: 'task', projectId }]));
                    continue;
                }
                const typeIndex = intOf(link, 'Type') ?? 1;
                const dependencyType = DEPENDENCY_TYPES[typeIndex];
                if (!dependencyType) stop('mspdi-dependency-invalid', `${linkWhere}: Type ${String(typeIndex)} is not supported.`, { category: 'format', path: linkWhere });
                const rawLag = intOf(link, 'LinkLag') ?? 0;
                const format = intOf(link, 'LagFormat');
                if (!Number.isInteger(rawLag)) stop('mspdi-dependency-invalid', `${linkWhere}: LinkLag must be an integer.`, { category: 'format', path: linkWhere });
                if (format === undefined) stop('mspdi-dependency-invalid', `${linkWhere}: LagFormat is required with LinkLag.`, { category: 'format', path: linkWhere });
                const sign = rawLag < 0 ? -1 : 1;
                const magnitude = BigInt(Math.abs(rawLag));
                const lagCalendar = { kind: 'successor' };
                let lag: Rec;
                if (format === 19 || format === 20) {
                    ledger.add(loss('converted', 'mspdi-lag-percent', 'A percentage lag was read in the percent lag format against the predecessor working duration; review its base.', linkWhere));
                    lag = { basis: 'predecessor-working-duration', calendar: lagCalendar, kind: 'ratio', ratio: formatDecimal(sign === -1 ? -((magnitude * 1_000_000_000n) / 10_000n) : (magnitude * 1_000_000_000n) / 10_000n) };
                    if (sign === -1) lag['ratio'] = formatDecimal((magnitude * 1_000_000_000n) / 10_000n);
                } else {
                    if (![3, 4, 5, 6, 7, 8, 9, 10, 11, 12].includes(format)) ledger.add(loss('converted', `mspdi-lag-format:${format}`, `LagFormat ${format} is not a published duration format; the lag was read as minutes.`, linkWhere));
                    if (format === 11 || format === 12) ledger.add(loss('converted', 'mspdi-lag-months', 'Month-based lag was converted to working time with the project conversions.', linkWhere));
                    lag = { calendar: lagCalendar, kind: 'duration', sign, value: { basis: format % 2 === 0 && format >= 4 && format <= 12 ? 'elapsed' : 'working', unit: 'second', value: formatDecimal(magnitude * 6n * 1_000_000_000n) } };
                    ledger.add(loss('converted', 'mspdi-lag-calendar', 'The lag calendar is not in the file; the project default (successor calendar) was assumed.', linkWhere));
                }
                if (!taskIds.has(predecessorUid)) stop('mspdi-dependency-invalid', `${linkWhere}: predecessor ${predecessorUid} does not exist.`, { category: 'format', path: linkWhere });
                const dependencyId = ctx.id('dependency', 'string', `${predecessorUid}>${uid}`, projectId);
                dependencies.push({
                    from: { projectId, taskId: taskIds.get(predecessorUid) },
                    id: dependencyId,
                    lag: lag.kind === 'ratio' && sign === -1 ? { ...lag, ratio: `-${lag['ratio'] as string}` } : lag,
                    projectId,
                    to: { projectId, taskId: id },
                    type: dependencyType
                });
            }

            // task baselines
            for (const baseline of childrenOf(element, 'Baseline')) {
                const number = intOf(baseline, 'Number');
                if (number === undefined || !Number.isInteger(number) || number < 0 || number > 10) stop('mspdi-baseline-invalid', `${where}: a Baseline needs a Number from 0 to 10.`, { category: 'format', path: where });
                const start = ctx.local(childText(baseline, 'Start'), `${where}.Baseline.Start`, uid);
                const finish = ctx.local(childText(baseline, 'Finish'), `${where}.Baseline.Finish`, uid);
                const entry: Rec = { segments: [], task: { projectId, taskId: id } };
                if (start) entry['start'] = start;
                if (finish) entry['finish'] = finish;
                const duration = ctx.duration(childText(baseline, 'Duration'), `${where}.Baseline.Duration`);
                if (duration) entry['duration'] = duration;
                const work = ctx.work(childText(baseline, 'Work'), `${where}.Baseline.Work`);
                if (work) entry['work'] = work;
                if (!start && !finish && !duration && !work) continue;
                (baselineSources.get(number) ?? baselineSources.set(number, { assignments: [], tasks: [] }).get(number)!).tasks.push(entry);
            }
        });
        if (recalculated) ledger.add(loss('converted', 'mspdi-recalculated-dates', 'Calculated Start and Finish values of automatically scheduled tasks are not imported; the plan recalculates them.', '$.Tasks'));
        if (notesUsed.value) customFields.push({ id: 'mspdi-notes', name: 'notes', namespace: 'mspdi', owner: 'task', required: false, valueType: 'text' } as GanttCustomField);

        // ---- assignments ----
        const assignments: Rec[] = [];
        for (const element of childrenOf(child(root, 'Assignments'), 'Assignment')) {
            const uid = childText(element, 'UID')?.trim();
            const taskUid = childText(element, 'TaskUID')?.trim();
            const resourceUid = childText(element, 'ResourceUID')?.trim();
            if (!uid || !/^\d+$/.test(uid)) stop('mspdi-assignment-invalid', 'An assignment needs an integer UID.', { category: 'format', path: '$.Assignments' });
            const where = `$.Assignments[${uid}]`;
            if (resourceUid === '-65535' || resourceUid === undefined || taskUid === '0') continue;
            if (!taskUid || !taskIds.has(taskUid)) stop('mspdi-assignment-invalid', `${where}: task ${String(taskUid)} does not exist.`, { category: 'format', path: where });
            if (!resourceIds.has(resourceUid)) stop('mspdi-assignment-invalid', `${where}: resource ${resourceUid} does not exist.`, { category: 'format', path: where });
            const id = ctx.id('assignment', 'integer', uid, projectId);
            const kind = resourceKinds.get(resourceUid) as string;
            const unitsText = childText(element, 'Units')?.trim();
            const units = unitsText ? parseDecimal(unitsText) : null;
            if (unitsText && units === null) stop('mspdi-assignment-invalid', `${where}: Units "${unitsText}" is not an exact decimal.`, { category: 'format', path: where });
            const actualPeriods: Rec[] = [];
            const workPeriods: Rec[] = [];
            for (const data of childrenOf(element, 'TimephasedData')) {
                const type = intOf(data, 'Type');
                const start = ctx.local(childText(data, 'Start'), `${where}.TimephasedData`, uid);
                const finish = ctx.local(childText(data, 'Finish'), `${where}.TimephasedData`, uid);
                const valueText = childText(data, 'Value')?.trim();
                if (type === 1 || type === 2) {
                    const work = ctx.work(valueText, `${where}.TimephasedData.Value`);
                    if (!start || !finish || !work) stop('mspdi-assignment-invalid', `${where}: a TimephasedData entry needs Start, Finish and a work Value.`, { category: 'format', path: where });
                    const period = { range: { end: finish, start }, work };
                    workPeriods.push(period);
                    if (type === 2) actualPeriods.push({ ...period, protected: true });
                } else if (type !== undefined && [4, 5, 6, 9, 10].includes(type)) ledger.add(loss('opaque', `mspdi-timephased:${type}`, `Time-phased type ${type} is kept as provenance only; this profile reads types 1 and 2.`, where));
                else ledger.add(loss('opaque', `mspdi-timephased:${String(type)}`, `Time-phased type ${String(type)} is not a supported published type and stays opaque.`, where));
            }
            workPeriods.sort((a, b) => ((a['range'] as Rec)['start'] as string).localeCompare((b['range'] as Rec)['start'] as string));
            const record: Rec = {
                contour: workPeriods.length ? { kind: 'work', periods: workPeriods } : { kind: 'flat' },
                id,
                kind,
                participation: 'driving',
                projectId,
                resource: { projectId, resourceId: resourceIds.get(resourceUid), scope: 'project' },
                task: { projectId, taskId: taskIds.get(taskUid) }
            };
            if (kind === 'material') {
                if (units !== null) record['material'] = { quantity: formatDecimal(units), unit: resourceUnits.get(resourceUid) ?? 'unit' };
            } else if (units !== null) record['units'] = formatDecimal(units);
            const work = ctx.work(childText(element, 'Work'), `${where}.Work`);
            if (work) record['work'] = work;
            const actualWork = ctx.work(childText(element, 'ActualWork'), `${where}.ActualWork`);
            if (actualWork && !isZeroDuration(childText(element, 'ActualWork'))) record['actualWork'] = actualWork;
            const remainingWork = ctx.work(childText(element, 'RemainingWork'), `${where}.RemainingWork`);
            if (remainingWork) record['remainingWork'] = remainingWork;
            if (actualPeriods.length) record['actualPeriods'] = actualPeriods;
            const data = readExtended(element, where);
            void data;
            assignments.push(record);
            for (const baseline of childrenOf(element, 'Baseline')) {
                const number = intOf(baseline, 'Number');
                if (number === undefined || !Number.isInteger(number) || number < 0 || number > 10) stop('mspdi-baseline-invalid', `${where}: a Baseline needs a Number from 0 to 10.`, { category: 'format', path: where });
                const baselineWork = ctx.work(childText(baseline, 'Work'), `${where}.Baseline.Work`);
                if (!baselineWork) continue;
                (baselineSources.get(number) ?? baselineSources.set(number, { assignments: [], tasks: [] }).get(number)!).assignments.push({
                    ...cloneJson(record),
                    actualPeriods: undefined,
                    actualWork: undefined,
                    remainingWork: undefined,
                    work: baselineWork
                });
            }
        }

        // ---- baselines ----
        const capturedAt = ctx.local(childText(root, 'LastSaved') ?? childText(root, 'CreationDate'), '$.LastSaved') ?? anchor;
        const baselines: Rec[] = [...baselineSources]
            .sort((a, b) => a[0] - b[0])
            .map(([number, source]) => ({
                assignments: source.assignments.map((entry) => JSON.parse(JSON.stringify(entry)) as Rec),
                calendars: cloneJson(calendars),
                capturedAt,
                context: { documentId, editRevision: 0, editVersion: 1, settingsRevision: 0 },
                costs: [],
                externalSlot: number,
                id: ctx.id('baseline', 'integer', String(number), projectId),
                name: number === 0 ? 'Baseline' : `Baseline ${number}`,
                projectSettings: [{ projectId, settings: '__settings__' }],
                tasks: source.tasks
            }));
        if (baselines.length)
            ledger.add(loss('converted', 'mspdi-baseline-capture', 'XML has no baseline name, capture revision or historical calendar. The imported calendars and settings were captured for each baseline; review them.', '$.Baseline'));

        // ---- the model ----
        const projectInput: Rec = {
            anchor,
            direction: forward ? 'forward' : 'backward',
            id: projectId,
            name: truncateName(projectName),
            zone,
            ...(calendarIds.get(childText(root, 'CalendarUID')?.trim() ?? '') ? { calendarId: calendarIds.get(childText(root, 'CalendarUID')!.trim()) } : {}),
            ...(statusDate ? { statusDate } : {}),
            settings,
            businessId: projectUid
        };
        const retained = (options.target?.externalIds ?? []).filter((entry) => !(entry.system === SYSTEM && entry.fileId === fileId));
        const unique = new Map<string, GanttExternalId>();
        for (const entry of [...retained, ...ctx.idMap]) unique.set([entry.system, entry.fileId, entry.entity, entry.externalId.kind, entry.externalId.value, entry.projectId ?? ''].join('|'), entry);
        const input = {
            assignments,
            baselines,
            calendars,
            currency: currency === undefined ? undefined : { currency, fractionDigits: intOf(root, 'CurrencyDigits') ?? 2, roundAt: 'line', rounding: 'half-even' },
            customFields,
            dependencies,
            externalIds: [...unique.values()],
            id: documentId,
            name: truncateName(projectName),
            projects: [projectInput],
            provenance: [{ at: capturedAt, id: stableId('prov', fileId, projectUid), kind: 'import', note: `Imported from Microsoft Project XML (SaveVersion ${saveVersion})`, profile: GANTT_MSPDI_PROFILE }],
            resources,
            tasks
        } as unknown as GanttModelInput;
        bounds.progress('Validating candidate', tasks.length, tasks.length);
        let built = createGanttModel(input);
        if (built.ok && baselines.length) {
            const settingsOf = (built.value.projects[0] as unknown as Rec)['settings'];
            const patched = { ...(input as unknown as Rec), baselines: baselines.map((baseline) => ({ ...baseline, projectSettings: [{ projectId, settings: settingsOf }] })) } as unknown as GanttModelInput;
            built = createGanttModel(patched);
        }
        if (!built.ok) return failure('invalid', built.diagnostics);
        void notesUsed;
        return success(createCandidate({ diagnostics: built.diagnostics, idMap: [...unique.values()], losses: ledger.all as readonly Loss[], model: built.value, profile: GANTT_MSPDI_PROFILE }), built.diagnostics);
    });
}

function truncateName(name: string): string {
    return [...name].slice(0, 256).join('');
}
