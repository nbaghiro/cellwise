declare module "virtual:cellwise-outline" {
    import type { CatalogOutline } from "@cellwise/content/catalog-outline";

    const outline: CatalogOutline;
    export default outline;
}

/** The accounts VITE_DEMO_ACCOUNTS lists, for the auth pages' picker. Empty when it's unset. */
declare module "virtual:cellwise-accounts" {
    const accounts: readonly { label: string; email: string; password: string }[];
    export default accounts;
}

interface ImportMetaEnv {
    /** True when the build was given VITE_DEMO_ACCOUNTS, which turns on the picker. */
    readonly VITE_ACCOUNT_PICKER: boolean;
}
