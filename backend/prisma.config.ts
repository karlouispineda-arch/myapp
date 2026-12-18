import "dotenv/config";
import { definePrismaConfig } from "prisma/config";

import {
  defineConfig as definePostgresConfig,
  postgres18,
  postgresDriver,
} from "@prisma/orm-postgres/config";

export default definePrismaConfig({
  orm: definePostgresConfig({
    contract: {
      path: "./src/prisma/tenant/contract.prisma",
      requiredCapabilities: [...postgres18, ...postgresDriver],
    },
    output: "./src/prisma/tenant",
    migrations: {
      dir: "./src/prisma/tenant/migrations",
    },
    db: {
      connection: process.env["DIRECT_URL"],
    },
  }),
});