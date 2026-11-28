export interface LogEntry {
    level: "info" | "warn" | "error";
    msg: string;
    [field: string]: unknown;
}

export type Log = (entry: LogEntry) => void;

export const silent: Log = () => undefined;

/** One JSON object per line: info to stdout, warnings and errors to stderr. */
export const writeLog: Log = (entry) => {
    const line = `${JSON.stringify({ time: new Date().toISOString(), ...entry })}\n`;
    (entry.level === "info" ? process.stdout : process.stderr).write(line);
};
