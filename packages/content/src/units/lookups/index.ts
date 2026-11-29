// This unit's exercises in the order the unit page lists them, one file each in this folder.
import type { ExerciseEntry } from "../../schema";
import approximateMatchOnPurpose from "./approximate-match-on-purpose";
import caseCatalogue from "./case-parts-catalogue";
import chooseOffsetAndIndirect from "./choose-offset-and-indirect";
import hlookup from "./hlookup";
import indexAndMatch from "./index-and-match";
import lookItUp from "./look-it-up";
import lookupsAcrossSheets from "./lookups-across-sheets";
import lookupsOnTwoConditions from "./lookups-on-two-conditions";
import theApproximateMatchTrap from "./the-approximate-match-trap";
import twoWayLookups from "./two-way-lookups";
import vlookupExactMatch from "./vlookup-exact-match";
import whenNothingIsFound from "./when-nothing-is-found";
import xmatch from "./xmatch";

export const exercises: readonly ExerciseEntry[] = [
    vlookupExactMatch,
    theApproximateMatchTrap,
    approximateMatchOnPurpose,
    hlookup,
    indexAndMatch,
    lookItUp,
    whenNothingIsFound,
    twoWayLookups,
    xmatch,
    lookupsOnTwoConditions,
    lookupsAcrossSheets,
    chooseOffsetAndIndirect,
    caseCatalogue,
];
