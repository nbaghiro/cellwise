// This unit's exercises in the order the unit page lists them, one file each in this folder.
import type { ExerciseEntry } from "../../schema";
import caseMailingList from "./case-mailing-list";
import concatAndTextjoin from "./concat-and-textjoin";
import leftRightMid from "./left-right-mid";
import lenFindSearch from "./len-find-search";
import numbersStoredAsText from "./numbers-stored-as-text";
import regularExpressions from "./regular-expressions";
import substituteAndReplace from "./substitute-and-replace";
import text from "./text";
import textFunctions from "./text-functions";
import textsplit from "./textsplit";
import trimAndClean from "./trim-and-clean";
import upperLowerProper from "./upper-lower-proper";

export const exercises: readonly ExerciseEntry[] = [
    leftRightMid,
    lenFindSearch,
    upperLowerProper,
    trimAndClean,
    concatAndTextjoin,
    text,
    substituteAndReplace,
    textFunctions,
    textsplit,
    numbersStoredAsText,
    regularExpressions,
    caseMailingList,
];
