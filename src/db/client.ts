import { drizzle } from "drizzle-orm/expo-sqlite";
import { openDatabaseSync } from "expo-sqlite";
import * as schema from "./schema";

// Banco único, local, sem servidor — nome do arquivo fica no sandbox do app.
const sqlite = openDatabaseSync("clothet.db", { enableChangeListener: true });

export const db = drizzle(sqlite, { schema });
