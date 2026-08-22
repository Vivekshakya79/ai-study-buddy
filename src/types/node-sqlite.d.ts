/**
 * Minimal ambient type declarations for Node's built-in `node:sqlite`
 * module (available since Node 22.5, stable in Node 24).
 *
 * The project pins `@types/node@^20`, which predates `node:sqlite` and does
 * not ship these types. Declaring the small API surface we actually use here
 * keeps the project on zero new/updated dependencies while remaining fully
 * type-safe under `strict` mode.
 *
 * Only the members used by `src/lib/persistence/db.ts` and
 * `src/lib/persistence/repositories.ts` are declared.
 */
declare module "node:sqlite" {
  /** Values that can be bound to a prepared statement parameter. */
  export type SQLInputValue = null | number | bigint | string | ArrayBufferView;

  /** Result of a successful `run()` on a prepared statement. */
  export interface StatementResultingChanges {
    changes: number | bigint;
    lastInsertRowid: number | bigint;
  }

  /** A prepared, reusable SQL statement. */
  export interface StatementSync {
    run(...anonymousParameters: SQLInputValue[]): StatementResultingChanges;
    get(...anonymousParameters: SQLInputValue[]): unknown;
    all(...anonymousParameters: SQLInputValue[]): unknown[];
  }

  /** Options accepted by the `DatabaseSync` constructor. */
  export interface DatabaseSyncOptions {
    open?: boolean;
    readOnly?: boolean;
    enableForeignKeyConstraints?: boolean;
    enableDoubleQuotedStringLiterals?: boolean;
    allowExtension?: boolean;
    timeout?: number;
  }

  /** Synchronous SQLite database connection. */
  export class DatabaseSync {
    constructor(location: string | Buffer, options?: DatabaseSyncOptions);
    exec(sql: string): void;
    prepare(sql: string): StatementSync;
    close(): void;
  }
}