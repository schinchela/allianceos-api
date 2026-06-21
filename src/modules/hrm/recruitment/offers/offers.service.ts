export class OffersService {
  constructor(private db: D1Database) {}

  async list(associationId: string) {
    const result = await this.db
      .prepare(`
        SELECT
          o.*,
          c.display_name AS candidate_name,
          c.email,
          c.phone,
          jo.job_code,
          jo.job_title
        FROM hr_offers o
        JOIN hr_candidates c
          ON c.id = o.candidate_id
          AND c.association_id = o.association_id
        JOIN hr_job_openings jo
          ON jo.id = o.job_opening_id
          AND jo.association_id = o.association_id
        WHERE o.association_id = ?
        ORDER BY o.created_at DESC
      `)
      .bind(associationId)
      .all();

    return result.results || [];
  }

  async create(associationId: string, payload: any) {
    const id = crypto.randomUUID();

    const countRow = await this.db
      .prepare(`
        SELECT COUNT(*) AS total
        FROM hr_offers
        WHERE association_id = ?
      `)
      .bind(associationId)
      .first<any>();

    const offerNumber =
      payload.offer_number ||
      `OFF-${String(Number(countRow?.total || 0) + 1).padStart(4, "0")}`;

    await this.db
      .prepare(`
        INSERT INTO hr_offers (
          id,
          association_id,
          offer_number,
          application_id,
          candidate_id,
          job_opening_id,
          offered_ctc,
          joining_date,
          status,
          remarks,
          created_at,
          updated_at
        )
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, datetime('now'), datetime('now'))
      `)
      .bind(
        id,
        associationId,
        offerNumber,
        payload.application_id,
        payload.candidate_id,
        payload.job_opening_id,
        Number(payload.offered_ctc || 0),
        payload.joining_date || null,
        payload.status || "DRAFT",
        payload.remarks || null
      )
      .run();

    return { id, offer_number: offerNumber };
  }

  async submitForApproval(associationId: string, id: string, actorId?: string | null) {
    const offer = await this.db
      .prepare(`
        SELECT
          o.*,
          c.display_name AS candidate_name,
          jo.job_title
        FROM hr_offers o
        JOIN hr_candidates c
          ON c.id = o.candidate_id
          AND c.association_id = o.association_id
        JOIN hr_job_openings jo
          ON jo.id = o.job_opening_id
          AND jo.association_id = o.association_id
        WHERE o.association_id = ?
        AND o.id = ?
        LIMIT 1
      `)
      .bind(associationId, id)
      .first<any>();

    if (!offer) {
      throw new Error("Offer not found.");
    }

    const existing = await this.db
      .prepare(`
        SELECT id
        FROM approval_requests
        WHERE association_id = ?
        AND module_key = 'HRM'
        AND entity_type = 'RECRUITMENT_OFFER'
        AND entity_id = ?
        AND status = 'PENDING'
        LIMIT 1
      `)
      .bind(associationId, id)
      .first<any>();

    if (existing?.id) {
      return {
        id,
        approval_request_id: existing.id,
        status: "PENDING_APPROVAL",
      };
    }

    await this.db
      .prepare(`
        UPDATE hr_offers
        SET status = 'PENDING_APPROVAL',
            updated_at = datetime('now')
        WHERE association_id = ?
        AND id = ?
      `)
      .bind(associationId, id)
      .run();

    const approvalId = crypto.randomUUID();
    const now = new Date().toISOString();

    await this.db
      .prepare(`
        INSERT INTO approval_requests (
          id,
          association_id,
          module_key,
          entity_type,
          entity_id,
          title,
          description,
          requested_by,
          requested_at,
          status,
          current_step,
          priority,
          created_at,
          updated_at
        )
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, datetime('now'), datetime('now'))
      `)
      .bind(
        approvalId,
        associationId,
        "HRM",
        "RECRUITMENT_OFFER",
        id,
        `Offer approval: ${offer.candidate_name || "Candidate"}`,
        `${offer.job_title || "Job"} · CTC ₹${Number(
          offer.offered_ctc || 0
        ).toLocaleString("en-IN")} · Joining ${offer.joining_date || "-"}`,
        actorId || null,
        now,
        "PENDING",
        1,
        "NORMAL"
      )
      .run();

    return {
      id,
      approval_request_id: approvalId,
      status: "PENDING_APPROVAL",
    };
  }

  async changeStatus(associationId: string, id: string, status: string) {
    await this.db
      .prepare(`
        UPDATE hr_offers
        SET status = ?,
            updated_at = datetime('now')
        WHERE association_id = ?
        AND id = ?
      `)
      .bind(status, associationId, id)
      .run();

    if (status === "ACCEPTED") {
      const offer = await this.db
        .prepare(`
          SELECT *
          FROM hr_offers
          WHERE association_id = ?
          AND id = ?
          LIMIT 1
        `)
        .bind(associationId, id)
        .first<any>();

      if (offer) {
        const existing = await this.db
          .prepare(`
            SELECT id
            FROM hr_joining_tracker
            WHERE association_id = ?
            AND offer_id = ?
            LIMIT 1
          `)
          .bind(associationId, id)
          .first<any>();

        if (!existing) {
          await this.db
            .prepare(`
              INSERT INTO hr_joining_tracker (
                id,
                association_id,
                offer_id,
                application_id,
                candidate_id,
                job_opening_id,
                document_collection_status,
                background_verification_status,
                offer_acceptance_status,
                joining_confirmation_status,
                status,
                created_at,
                updated_at
              )
              VALUES (
                ?, ?, ?, ?, ?, ?,
                'PENDING',
                'PENDING',
                'COMPLETED',
                'PENDING',
                'PENDING',
                datetime('now'),
                datetime('now')
              )
            `)
            .bind(
              crypto.randomUUID(),
              associationId,
              offer.id,
              offer.application_id,
              offer.candidate_id,
              offer.job_opening_id
            )
            .run();
        }
      }
    }

    return { id, status };
  }

  async delete(associationId: string, id: string) {
    await this.db
      .prepare(`
        DELETE FROM hr_offers
        WHERE association_id = ?
        AND id = ?
      `)
      .bind(associationId, id)
      .run();

    return true;
  }
}