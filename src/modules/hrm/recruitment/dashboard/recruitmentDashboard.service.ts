export class RecruitmentDashboardService {
  constructor(private db: D1Database) {}

  async getDashboard(associationId: string) {
    const [
      jobs,
      candidates,
      applications,
      interviews,
      offers,
      joining,
    ] = await Promise.all([
      this.db.prepare(`
        SELECT COUNT(*) AS total
        FROM hr_job_openings
        WHERE association_id = ?
        AND status = 'OPEN'
      `).bind(associationId).first<any>(),

      this.db.prepare(`
        SELECT COUNT(*) AS total
        FROM hr_candidates
        WHERE association_id = ?
      `).bind(associationId).first<any>(),

      this.db.prepare(`
        SELECT COUNT(*) AS total
        FROM hr_applications
        WHERE association_id = ?
      `).bind(associationId).first<any>(),

      this.db.prepare(`
        SELECT COUNT(*) AS total
        FROM hr_interviews
        WHERE association_id = ?
      `).bind(associationId).first<any>(),

      this.db.prepare(`
        SELECT COUNT(*) AS total
        FROM hr_offers
        WHERE association_id = ?
      `).bind(associationId).first<any>(),

      this.db.prepare(`
        SELECT COUNT(*) AS total
        FROM hr_joining_tracker
        WHERE association_id = ?
        AND status <> 'CONVERTED'
      `).bind(associationId).first<any>(),
    ]);

    const recentApplications = await this.db
      .prepare(`
        SELECT
          a.id,
          a.applied_date,
          c.display_name AS candidate_name,
          j.job_title
        FROM hr_applications a
        JOIN hr_candidates c
          ON c.id = a.candidate_id
        JOIN hr_job_openings j
          ON j.id = a.job_opening_id
        WHERE a.association_id = ?
        ORDER BY a.created_at DESC
        LIMIT 10
      `)
      .bind(associationId)
      .all();

    const upcomingInterviews = await this.db
      .prepare(`
        SELECT
          i.id,
          i.interview_round,
          i.scheduled_at,
          c.display_name AS candidate_name
        FROM hr_interviews i
        JOIN hr_candidates c
          ON c.id = i.candidate_id
        WHERE i.association_id = ?
        ORDER BY i.scheduled_at ASC
        LIMIT 10
      `)
      .bind(associationId)
      .all();

    return {
      stats: {
        openJobs: jobs?.total || 0,
        candidates: candidates?.total || 0,
        applications: applications?.total || 0,
        interviews: interviews?.total || 0,
        offers: offers?.total || 0,
        joiningPending: joining?.total || 0,
      },
      recentApplications: recentApplications.results || [],
      upcomingInterviews: upcomingInterviews.results || [],
    };
  }
}