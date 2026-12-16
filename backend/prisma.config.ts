
import "dotenv/config";
import { definePrismaConfig } from "prisma/config";

import {
  defineConfig as definePostgresConfig,
  postgres18,
  postgresDriver,
} from "@prisma/orm-postgres/config";

export default definePrismaConfig({
  orm: definePostgresConfig({
    contract: "src/prisma/contract.prisma",

    output: "src/prisma",

    db: {
      connection: process.env["DIRECT_URL"],
    },
  }),
});
