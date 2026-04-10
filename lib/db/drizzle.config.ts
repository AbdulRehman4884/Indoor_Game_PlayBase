import { defineConfig } from "drizzle-kit";
import { config as loadEnv } from "dotenv";
import path from "path";
import { fileURLToPath } from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
// Reuse API server .env so one DATABASE_URL is enough for push + runtime
loadEnv({ path: path.resolve(__dirname, "../../artifacts/api-server/.env") });
loadEnv({ path: path.resolve(__dirname, ".env") });

if (!process.env.DATABASE_URL) {
  throw new Error("DATABASE_URL, ensure the database is provisioned");
}

// Use forward slashes so drizzle-kit resolves schema on Windows
const schemaPath = path.join(__dirname, "src", "schema", "index.ts").replace(/\\/g, "/");

export default defineConfig({
  schema: schemaPath,
  dialect: "postgresql",
  dbCredentials: {
    url: process.env.DATABASE_URL,
  },
});
