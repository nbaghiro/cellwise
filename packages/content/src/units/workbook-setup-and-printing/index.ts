// This unit's exercises in the order the unit page lists them, one file each in this folder.
import type { ExerciseEntry } from "../../schema";
import casePrintTheInvoice from "./case-print-the-invoice";
import headersAndFooters from "./headers-and-footers";
import hyperlinks from "./hyperlinks";
import inspectBeforeYouSend from "./inspect-before-you-send";
import openATextOrCsvFile from "./open-a-text-or-csv-file";
import pageBreaks from "./page-breaks";
import pageSetup from "./page-setup";
import printAreaAndTitles from "./print-area-and-titles";
import printSettings from "./print-settings";
import saveInOtherFormats from "./save-in-other-formats";
import viewsPropertiesAndShowFormulas from "./views-properties-and-show-formulas";

export const exercises: readonly ExerciseEntry[] = [
    openATextOrCsvFile,
    hyperlinks,
    viewsPropertiesAndShowFormulas,
    pageSetup,
    printAreaAndTitles,
    headersAndFooters,
    pageBreaks,
    printSettings,
    saveInOtherFormats,
    inspectBeforeYouSend,
    casePrintTheInvoice,
];
