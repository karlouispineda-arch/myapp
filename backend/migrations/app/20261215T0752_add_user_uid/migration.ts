#!/usr/bin/env -S node
import type { Contract as End } from '../../snapshots/ef5ea84961b33968d62140cf3e90c4b5f0f3d882e77452285dfd1af196e78952/contract';
import endContract from '../../snapshots/ef5ea84961b33968d62140cf3e90c4b5f0f3d882e77452285dfd1af196e78952/contract.json' with { type: 'json' };
import type { Contract as Start } from '../../snapshots/f07d260ae1fb6b3dfec89c5855f24176fd8516ee02642edf864860a00ff6e64d/contract';
import startContract from '../../snapshots/f07d260ae1fb6b3dfec89c5855f24176fd8516ee02642edf864860a00ff6e64d/contract.json' with { type: 'json' };
import { Migration, MigrationCLI } from '@prisma/orm-postgres/migration';

export default class M extends Migration<Start, End> {
  override readonly startContractJson = startContract;
  override readonly endContractJson = endContract;

  override get operations() {
    return [
      this.addUnique({
        schema: 'public',
        table: 'User',
        constraint: 'User_uid_key',
        columns: ['uid'],
      }),
    ];
  }
}

MigrationCLI.run(import.meta.url, M);
