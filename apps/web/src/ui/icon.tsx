import { iconParts, isIconName } from "@cellwise/brand";
import { Svg } from "./svg";

/** A Lucide icon by a name from content or a format, or a plain square for one not in the set. */
export function Icon(props: { name: string }) {
    return <Svg parts={iconParts(isIconName(props.name) ? props.name : "square")} />;
}
