import { connect } from "node:net";

// With stand-ins on, the API the suite starts needs Postgres. Say so at once rather than letting
// every database journey fail on its own.
export default async function globalSetup(): Promise<void> {
    const database = process.env["CELLWISE_E2E_DATABASE"];
    if (!database) return;
    const url = new URL(database);
    const host = url.hostname;
    const port = Number(url.port || 5432);
    const reachable = await new Promise<boolean>((done) => {
        const socket = connect({ host, port, timeout: 3000 });
        const finish = (ok: boolean) => {
            socket.destroy();
            done(ok);
        };
        socket.once("connect", () => {
            finish(true);
        });
        socket.once("timeout", () => {
            finish(false);
        });
        socket.once("error", () => {
            finish(false);
        });
    });
    if (!reachable)
        throw new Error(
            `Postgres isn't reachable at ${host}:${String(port)}. Start it with pnpm services:up and ` +
                "apply the migrations with pnpm db:migrate, or run without CELLWISE_STAND_INS=1.",
        );
}
