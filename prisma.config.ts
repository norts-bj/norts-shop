import "dotenv/config";
import { defineConfig } from "prisma/config";

// Les migrations passent par la connexion directe (non poolée) de Neon.
// Sur Vercel, l'intégration Neon fournit DATABASE_URL_UNPOOLED.
const migrationUrl =
  process.env.DIRECT_URL ??
  process.env.DATABASE_URL_UNPOOLED ??
  process.env.DATABASE_URL;

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: {
    path: "prisma/migrations",
    seed: "tsx prisma/seed.ts",
  },
  datasource: {
    url: migrationUrl,
  },
});
