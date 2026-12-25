import { DataSourceOptions } from 'typeorm';

/* SQLite via the `sqlite3` package (TypeORM loads it with require('sqlite3')).
 * Boots offline with no database server. */
export const typeOrmConfig: DataSourceOptions = {
  type: 'sqlite',
  database: process.env.DB_PATH || './database.sqlite',
  synchronize: true,
  logging: process.env.DB_LOGGING === 'true',
  entities: [],
  migrations: [],
  subscribers: [],
};
