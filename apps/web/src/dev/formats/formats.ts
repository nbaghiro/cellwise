// Every format in packages/exercises/src/formats, found by file name and loaded on first use.
import { FormatLoader } from "@cellwise/exercises";

export const FORMATS = new FormatLoader(
    import.meta.glob("../../../../../packages/exercises/src/formats/*.ts"),
);
