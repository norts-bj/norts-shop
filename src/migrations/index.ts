import * as migration_20261229_221820_init from './20261229_221820_init';
import * as migration_20261230_153946_orders_delivery from './20261230_153946_orders_delivery';

export const migrations = [
  {
    up: migration_20261229_221820_init.up,
    down: migration_20261229_221820_init.down,
    name: '20261229_221820_init',
  },
  {
    up: migration_20261230_153946_orders_delivery.up,
    down: migration_20261230_153946_orders_delivery.down,
    name: '20261230_153946_orders_delivery'
  },
];
