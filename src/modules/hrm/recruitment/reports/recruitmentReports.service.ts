export class RecruitmentReportsService {
  constructor(private db: D1Database) {}

  async dashboard(associationId: string) {
    const [
      openJobs,
      candidates,
      applications,
      interviews,
      offers,
      joined,
    ] = await Promise.all([
      this.count("hr_job_openings", associationId, "status = 'OPEN'"),
      this.count("hr_candidates", associationId),
      this.count("hr_applications", associationId),
      this.count("hr_interviews", associationId),
      this.count("hr_offers", associationId),
      this.count("hr_candidates", associationId, "status = 'JOINED'"),
    ]);

    return {
      openJobs,
      candidates,
      applications,
      interviews,
      offers,
      joined,
    };
  }

  async applicationsByJob(associationId: string) {
    const result = await this.db
      .prepare(`
        SELECT
          jo.job_title,
          jo.job_code,
          COUNT(a.id) AS applications
        FROM hr_applications a
        JOIN hr_job_openings jo
          ON jo.id = a.job_opening_id
          AND jo.association_id = a.association_id
        WHERE a.association_id = ?
        GROUP BY jo.id, jo.job_title, jo.job_code
        ORDER BY applications DESC
      `)
      .bind(associationId)
      .all();

    return result.results || [];
  }

  async applicationsByMonth(associationId: string) {
    const result = await this.db
      .prepare(`
        SELECT
          substr(applied_date, 1, 7) AS month,
          COUNT(id) AS applications
        FROM hr_applications
        WHERE association_id = ?
        GROUP BY substr(applied_date, 1, 7)
        ORDER BY month DESC
      `)
      .bind(associationId)
      .all();

    return result.results || [];
  }

  async interviewFunnel(associationId: string) {
    const result = await this.db
      .prepare(`
        SELECT
          interview_round,
          COUNT(id) AS count
        FROM hr_interviews
        WHERE association_id = ?
        GROUP BY interview_round
      `)
      .bind(associationId)
      .all();

    return this.sortByOrder(result.results || [], "interview_round", [
      "SCREENING",
      "L1",
      "L2",
      "TECHNICAL",
      "HR",
      "FINAL",
    ]);
  }

  async offerFunnel(associationId: string) {
    const result = await this.db
      .prepare(`
        SELECT
          status,
          COUNT(id) AS count
        FROM hr_offers
        WHERE association_id = ?
        GROUP BY status
      `)
      .bind(associationId)
      .all();

    return this.sortByOrder(result.results || [], "status", [
      "DRAFT",
      "SENT",
      "ACCEPTED",
      "REJECTED",
      "EXPIRED",
    ]);
  }

  async hiringConversion(associationId: string) {
    const [applications, offers, acceptedOffers, joined] = await Promise.all([
      this.count("hr_applications", associationId),
      this.count("hr_offers", associationId),
      this.count("hr_offers", associationId, "status = 'ACCEPTED'"),
      this.count("hr_candidates", associationId, "status = 'JOINED'"),
    ]);

    return {
      applications,
      offers,
      acceptedOffers,
      joined,
      offerRate: this.percent(offers, applications),
      acceptanceRate: this.percent(acceptedOffers, offers),
      joiningRate: this.percent(joined, applications),
    };
  }

  private async count(
    tableName: string,
    associationId: string,
    whereClause?: string
  ) {
    const sql = `
      SELECT COUNT(*) AS total
      FROM ${tableName}
      WHERE association_id = ?
      ${whereClause ? `AND ${whereClause}` : ""}
    `;

    const row = await this.db.prepare(sql).bind(associationId).first<any>();

    return Number(row?.total || 0);
  }

  private percent(numerator: number, denominator: number) {
    if (!denominator) return 0;
    return Number(((numerator / denominator) * 100).toFixed(2));
  }

  private sortByOrder(rows: any[], key: string, order: string[]) {
    return [...rows].sort(
      (a, b) => order.indexOf(a[key]) - order.indexOf(b[key])
    );
  }
}