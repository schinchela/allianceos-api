export class BaseRepository {
  protected readonly db: D1Database;

  constructor(db: D1Database) {
    this.db = db;
  }

  protected async run(
    sql: string,
    params: Array<string | number | null> = [],
  ): Promise<D1Result> {
    return this.db.prepare(sql).bind(...params).run();
  }

  protected async first<T>(
    sql: string,
    params: Array<string | number | null> = [],
  ): Promise<T | null> {
    const result = await this.db.prepare(sql).bind(...params).first<T>();
    return result ?? null;
  }

  protected async all<T>(
    sql: string,
    params: Array<string | number | null> = [],
  ): Promise<T[]> {
    const result = await this.db.prepare(sql).bind(...params).all<T>();
    return result.results ?? [];
  }

  protected ensureFound<T>(
    value: T | null | undefined,
    message: string,
  ): T {
    if (!value) {
      throw new Error(message);
    }

    return value;
  }
}