import * as migration_20261229_221820_init from './20261229_221820_init';

export const migrations = [
  {
    up: migration_20261229_221820_init.up,
    down: migration_20261229_221820_init.down,
    name: '20261229_221820_init'
  },
];
