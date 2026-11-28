import { config } from "dotenv";
import { defineConfig } from "prisma/config";

config({ path: ".env.local" });
config({ path: ".env" });

const directUrl = process.env.DATABASE_URL_UNPOOLED ?? process.env.DIRECT_URL;

if (!directUrl) {
  throw new Error("Set DATABASE_URL_UNPOOLED (or DIRECT_URL) for Prisma migrations.");
}

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: {
    path: "prisma/migrations",
  },
  datasource: {
    url: directUrl,
  },
});
