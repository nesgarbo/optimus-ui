import { AircraftCabinChooseSeatsDoc } from '@/doc/diagram/aircraft-cabin/choose-seats-in-an-aircraft-doc';
import { AircraftCabinOwnershipDoc } from '@/doc/diagram/aircraft-cabin/diagram-and-application-ownership-doc';
import { AircraftCabinFeesDoc } from '@/doc/diagram/aircraft-cabin/exact-illustrative-fees-doc';
import { AircraftCabinCustomizeDoc } from '@/doc/diagram/aircraft-cabin/copy-and-customize-doc';
import { AircraftCabinKeyboardDoc } from '@/doc/diagram/aircraft-cabin/keyboard-navigation-and-lifecycle-doc';
import { AircraftCabinScopeDoc } from '@/doc/diagram/aircraft-cabin/scope-and-related-apis-doc';

/**
 * Page "Aircraft Cabin" of the Diagram docs (examples). Sections are the demos of the page, in the order of the original docs; each one is a
 * standalone `*-doc.ts` in `doc/diagram/aircraft-cabin/`.
 */
export const AIRCRAFT_CABIN_PAGE = {
    id: 'aircraft-cabin',
    label: 'Aircraft Cabin',
    group: 'examples',
    description: 'Choose, review and confirm seats for a fictional travel party.',
    children: [
        { id: 'aircraft-cabin-choose-seats-in-an-aircraft', label: 'Choose seats in an aircraft', component: AircraftCabinChooseSeatsDoc },
        { id: 'aircraft-cabin-diagram-and-application-ownership', label: 'Diagram and application ownership', component: AircraftCabinOwnershipDoc },
        { id: 'aircraft-cabin-exact-illustrative-fees', label: 'Exact illustrative fees', component: AircraftCabinFeesDoc },
        { id: 'aircraft-cabin-copy-and-customize', label: 'Copy and customize', component: AircraftCabinCustomizeDoc },
        { id: 'aircraft-cabin-keyboard-navigation-and-lifecycle', label: 'Keyboard, navigation and lifecycle', component: AircraftCabinKeyboardDoc },
        { id: 'aircraft-cabin-scope-and-related-apis', label: 'Scope and related APIs', component: AircraftCabinScopeDoc }
    ] as { id: string; label: string; component: unknown }[]
};
