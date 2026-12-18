
import "dotenv/config";

import { definePrismaConfig } from "prisma/config";

import {
  defineConfig as definePostgresConfig,
  postgres18,
  postgresDriver,
} from "@prisma/orm-postgres/config";

export default definePrismaConfig({
  parent: false,

  orm: definePostgresConfig({
    contract: {
      path: "./src/prisma/central/contract.prisma",
      requiredCapabilities: [...postgres18, ...postgresDriver],
    },

    output: "./src/prisma/central",

    migrations: {
      dir: "./src/prisma/central/migrations",
    },

    db: {
      connection: process.env["CENTRAL_DIRECT_URL"]!,
    },
  }),
});
