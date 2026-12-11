export type MaintenanceLanguage = 'en-US' | 'de-DE' | 'ar-AE';
type Translation = Record<MaintenanceLanguage, string>;
type City = 'berlin' | 'newYork' | 'dubai';

interface MaintenanceTask {
    readonly id: string;
    readonly city: City;
    readonly name: Translation;
    readonly start: string;
    readonly finish: string;
}

export const maintenanceCities = {
    berlin: { zone: 'Europe/Berlin', name: { 'en-US': 'Berlin', 'de-DE': 'Berlin', 'ar-AE': 'برلين' } },
    newYork: { zone: 'America/New_York', name: { 'en-US': 'New York', 'de-DE': 'New York', 'ar-AE': 'نيويورك' } },
    dubai: { zone: 'Asia/Dubai', name: { 'en-US': 'Dubai', 'de-DE': 'Dubai', 'ar-AE': 'دبي' } }
} as const satisfies Record<City, { zone: string; name: Translation }>;

export type MaintenanceZone = (typeof maintenanceCities)[City]['zone'];

export const maintenanceProjectId = 'maintenance';
export const maintenanceHandoffId = 'MH-01';
export const maintenanceAnchor = '2026-10-24T22:00:00Z';
export const maintenanceCalendar = {
    id: 'maintenance-coverage',
    name: 'Maintenance coverage',
    zone: maintenanceCities.berlin.zone,
    week: ([1, 2, 3, 4, 5, 6, 7] as const).map((day) => ({ day, shifts: [{ start: '00:00:00', end: '00:00:00', endDay: 1 as const }] }))
};

export const maintenanceTasks: readonly MaintenanceTask[] = [
    { id: maintenanceHandoffId, city: 'berlin', name: { 'en-US': 'Berlin handoff', 'de-DE': 'Übergabe Berlin', 'ar-AE': 'تسليم برلين' }, start: '2026-10-25T00:30:00Z', finish: '2026-10-25T01:30:00Z' },
    { id: 'MH-02', city: 'berlin', name: { 'en-US': 'Stage spares', 'de-DE': 'Ersatzteile', 'ar-AE': 'تجهيز القطع' }, start: maintenanceAnchor, finish: '2026-10-24T23:00:00Z' },
    { id: 'MH-03', city: 'berlin', name: { 'en-US': 'Save config', 'de-DE': 'Konfig sichern', 'ar-AE': 'حفظ الإعدادات' }, start: '2026-10-24T22:30:00Z', finish: '2026-10-24T23:30:00Z' },
    { id: 'MH-04', city: 'berlin', name: { 'en-US': 'Drain traffic', 'de-DE': 'Verkehr ableiten', 'ar-AE': 'تحويل الحركة' }, start: '2026-10-24T23:30:00Z', finish: '2026-10-25T00:30:00Z' },
    { id: 'MH-05', city: 'newYork', name: { 'en-US': 'Verify metrics', 'de-DE': 'Metriken prüfen', 'ar-AE': 'فحص المؤشرات' }, start: '2026-10-25T01:30:00Z', finish: '2026-10-25T03:30:00Z' },
    { id: 'MH-06', city: 'newYork', name: { 'en-US': 'Watch errors', 'de-DE': 'Fehler prüfen', 'ar-AE': 'مراقبة الأخطاء' }, start: '2026-10-25T01:45:00Z', finish: '2026-10-25T04:30:00Z' },
    { id: 'MH-07', city: 'newYork', name: { 'en-US': 'Check replicas', 'de-DE': 'Replikate prüfen', 'ar-AE': 'فحص النسخ' }, start: '2026-10-25T02:30:00Z', finish: '2026-10-25T04:00:00Z' },
    { id: 'MH-08', city: 'newYork', name: { 'en-US': 'Reopen traffic', 'de-DE': 'Verkehr freigeben', 'ar-AE': 'استئناف الحركة' }, start: '2026-10-25T04:30:00Z', finish: '2026-10-25T05:15:00Z' },
    { id: 'MH-09', city: 'newYork', name: { 'en-US': 'Brief Dubai', 'de-DE': 'Übergabe Dubai', 'ar-AE': 'تسليم دبي' }, start: '2026-10-25T05:15:00Z', finish: '2026-10-25T06:15:00Z' },
    { id: 'MH-10', city: 'dubai', name: { 'en-US': 'Test failover', 'de-DE': 'Failover testen', 'ar-AE': 'اختبار التبديل' }, start: '2026-10-25T06:15:00Z', finish: '2026-10-25T08:15:00Z' },
    { id: 'MH-11', city: 'dubai', name: { 'en-US': 'Check alerts', 'de-DE': 'Alarme prüfen', 'ar-AE': 'فحص التنبيهات' }, start: '2026-10-25T06:15:00Z', finish: '2026-10-25T09:00:00Z' },
    { id: 'MH-12', city: 'dubai', name: { 'en-US': 'Verify backups', 'de-DE': 'Backups prüfen', 'ar-AE': 'فحص الاحتياطيات' }, start: '2026-10-25T07:00:00Z', finish: '2026-10-25T09:30:00Z' },
    { id: 'MH-13', city: 'dubai', name: { 'en-US': 'Seal logs', 'de-DE': 'Logs sichern', 'ar-AE': 'حفظ السجلات' }, start: '2026-10-25T21:30:00Z', finish: '2026-10-25T23:00:00Z' },
    { id: 'MH-14', city: 'dubai', name: { 'en-US': 'Close window', 'de-DE': 'Wartungsende', 'ar-AE': 'إنهاء الصيانة' }, start: '2026-10-25T23:00:00Z', finish: '2026-10-26T00:30:00Z' },
    { id: 'MH-15', city: 'berlin', name: { 'en-US': 'File report', 'de-DE': 'Bericht ablegen', 'ar-AE': 'إيداع التقرير' }, start: '2026-10-26T00:30:00Z', finish: '2026-10-26T02:00:00Z' }
];

export const maintenanceLinks = [
    ['MH-03', 'MH-04'],
    ['MH-04', maintenanceHandoffId],
    [maintenanceHandoffId, 'MH-05'],
    ['MH-06', 'MH-08'],
    ['MH-08', 'MH-09'],
    ['MH-09', 'MH-10'],
    ['MH-12', 'MH-13'],
    ['MH-13', 'MH-14'],
    ['MH-14', 'MH-15']
] as const;

export const maintenanceLocales = {
    'en-US': {
        label: 'English',
        intl: 'en-US',
        zone: 'Display zone',
        language: 'Language',
        rtl: 'RTL layout',
        reverse: 'Reverse time',
        reset: 'Reset display',
        tasks: 'Maintenance tasks',
        timeline: 'Maintenance timeline',
        clockChange: 'Clock change',
        start: 'Starts',
        finish: 'Ends',
        empty: 'Select a task to see its local times',
        earlierLeft: 'Earlier dates on the left',
        earlierRight: 'Earlier dates on the right'
    },
    'de-DE': {
        label: 'Deutsch',
        intl: 'de-DE',
        zone: 'Anzeigezone',
        language: 'Sprache',
        rtl: 'RTL-Layout',
        reverse: 'Zeit umkehren',
        reset: 'Ansicht zurücksetzen',
        tasks: 'Wartungsaufgaben',
        timeline: 'Wartungszeitachse',
        clockChange: 'Zeitumstellung',
        start: 'Beginn',
        finish: 'Ende',
        empty: 'Aufgabe für die Ortszeiten auswählen',
        earlierLeft: 'Frühere Daten links',
        earlierRight: 'Frühere Daten rechts'
    },
    'ar-AE': {
        label: 'العربية',
        intl: 'ar-AE-u-nu-latn',
        zone: 'المنطقة الزمنية',
        language: 'اللغة',
        rtl: 'التخطيط من اليمين',
        reverse: 'عكس الزمن',
        reset: 'إعادة ضبط العرض',
        tasks: 'مهام الصيانة',
        timeline: 'الجدول الزمني للصيانة',
        clockChange: 'تغيير الساعة',
        start: 'البداية',
        finish: 'النهاية',
        empty: 'اختر مهمة لعرض توقيتها المحلي',
        earlierLeft: 'الأوقات الأسبق على اليسار',
        earlierRight: 'الأوقات الأسبق على اليمين'
    }
} satisfies Record<MaintenanceLanguage, Record<string, string>>;
