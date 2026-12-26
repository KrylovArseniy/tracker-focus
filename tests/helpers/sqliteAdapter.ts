/**
 Замена better-sqlite3 на встроенный в Node модуль node:sqlite.
 */
import { createRequire } from 'module';

const { DatabaseSync } = createRequire(import.meta.url)('node:sqlite');

export default class SqliteAdapter {
  private db: any;
  private depth = 0;

  constructor(filename: string) {
    this.db = new DatabaseSync(filename);
  }

  exec(sql: string) {
    this.db.exec(sql);
  }

  pragma(source: string) {
    this.db.exec(`PRAGMA ${source}`);
  }

  prepare(sql: string) {
    return this.db.prepare(sql);
  }

  /** вложенные транзакции работают через SAVEPOINT. */
  transaction<A extends unknown[], R>(fn: (...args: A) => R) {
    return (...args: A): R => {
      const name = `sp_${this.depth++}`;
      this.db.exec(`SAVEPOINT ${name}`);
      try {
        const result = fn(...args);
        this.db.exec(`RELEASE ${name}`);
        return result;
      } catch (error) {
        this.db.exec(`ROLLBACK TO ${name}`);
        this.db.exec(`RELEASE ${name}`);
        throw error;
      } finally {
        this.depth--;
      }
    };
  }

  close() {
    this.db.close();
  }
}
