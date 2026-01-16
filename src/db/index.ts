import knex, { Knex } from "knex";
import path from "path";

export * from "./models.js";

const DB_PATH = process.env.DB_PATH || path.join(__dirname, "../../db/threat_intel.db");

const config: Knex.Config = {
    client: "better-sqlite3",
    connection: {
        filename: DB_PATH,
    },
    useNullAsDefault: true,
    pool: {
        min: 1,
        max: 1,
    },
};

export const db = knex(config);
