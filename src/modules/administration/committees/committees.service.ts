export class CommitteesService {
  constructor(private db: D1Database) {}

  async list(associationId: string) {
    return this.db
      .prepare(
        `
        SELECT
          c.*,
          chair.organization_name AS chairperson_name,
          chair.membership_number AS chairperson_membership_number,
          vice.organization_name AS vice_chairperson_name,
          vice.membership_number AS vice_chairperson_membership_number,
          sec.organization_name AS secretary_name,
          sec.membership_number AS secretary_membership_number,
          COUNT(DISTINCT cm.id) AS member_count,
          COUNT(DISTINCT cr.id) AS resolution_count
        FROM administration_committees c
        LEFT JOIN member_organizations chair
          ON chair.id = c.chairperson_user_id
        LEFT JOIN member_organizations vice
          ON vice.id = c.vice_chairperson_user_id
        LEFT JOIN member_organizations sec
          ON sec.id = c.secretary_user_id
        LEFT JOIN administration_committee_members cm
          ON cm.committee_id = c.id
          AND cm.association_id = c.association_id
          AND cm.status = 'ACTIVE'
        LEFT JOIN administration_committee_resolutions cr
          ON cr.committee_id = c.id
          AND cr.association_id = c.association_id
        WHERE c.association_id = ?
        GROUP BY c.id
        ORDER BY c.committee_name ASC
        `
      )
      .bind(associationId)
      .all();
  }

  async create(associationId: string, body: any) {
    const id = crypto.randomUUID();

    await this.db
      .prepare(
        `
        INSERT INTO administration_committees (
          id,
          association_id,
          committee_code,
          committee_name,
          committee_type,
          description,
          chairperson_user_id,
          vice_chairperson_user_id,
          secretary_user_id,
          status,
          created_at,
          updated_at
        )
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, datetime('now'), datetime('now'))
        `
      )
      .bind(
        id,
        associationId,
        String(body.committee_code || "").trim().toUpperCase(),
        body.committee_name,
        body.committee_type || "STANDING",
        body.description || null,
        body.chairperson_user_id || null,
        body.vice_chairperson_user_id || null,
        body.secretary_user_id || null,
        body.status || "ACTIVE"
      )
      .run();

    return { id };
  }

  async update(associationId: string, id: string, body: any) {
    await this.db
      .prepare(
        `
        UPDATE administration_committees
        SET committee_code = ?,
            committee_name = ?,
            committee_type = ?,
            description = ?,
            chairperson_user_id = ?,
            vice_chairperson_user_id = ?,
            secretary_user_id = ?,
            status = ?,
            updated_at = datetime('now')
        WHERE id = ?
          AND association_id = ?
        `
      )
      .bind(
        String(body.committee_code || "").trim().toUpperCase(),
        body.committee_name,
        body.committee_type || "STANDING",
        body.description || null,
        body.chairperson_user_id || null,
        body.vice_chairperson_user_id || null,
        body.secretary_user_id || null,
        body.status || "ACTIVE",
        id,
        associationId
      )
      .run();

    return { id };
  }

  async remove(associationId: string, id: string) {
    await this.db
      .prepare(
        `
        DELETE FROM administration_committee_resolutions
        WHERE committee_id = ?
          AND association_id = ?
        `
      )
      .bind(id, associationId)
      .run();

    await this.db
      .prepare(
        `
        DELETE FROM administration_committee_members
        WHERE committee_id = ?
          AND association_id = ?
        `
      )
      .bind(id, associationId)
      .run();

    await this.db
      .prepare(
        `
        DELETE FROM administration_committees
        WHERE id = ?
          AND association_id = ?
        `
      )
      .bind(id, associationId)
      .run();

    return { id };
  }

  async members() {
    return this.db
      .prepare(
        `
        SELECT
          id,
          membership_number,
          organization_name,
          trade_name,
          status
        FROM member_organizations
        WHERE status = 'ACTIVE'
        ORDER BY organization_name ASC
        `
      )
      .all();
  }

  async listCommitteeMembers(associationId: string, committeeId: string) {
    return this.db
      .prepare(
        `
        SELECT
          cm.*,
          mo.organization_name,
          mo.membership_number,
          mo.trade_name
        FROM administration_committee_members cm
        LEFT JOIN member_organizations mo
          ON mo.id = cm.user_id
        WHERE cm.association_id = ?
          AND cm.committee_id = ?
        ORDER BY
          CASE cm.role
            WHEN 'CHAIRPERSON' THEN 1
            WHEN 'VICE_CHAIRPERSON' THEN 2
            WHEN 'SECRETARY' THEN 3
            WHEN 'TREASURER' THEN 4
            ELSE 5
          END,
          mo.organization_name ASC
        `
      )
      .bind(associationId, committeeId)
      .all();
  }

  async addCommitteeMember(
    associationId: string,
    committeeId: string,
    body: any
  ) {
    const id = crypto.randomUUID();

    await this.db
      .prepare(
        `
        INSERT INTO administration_committee_members (
          id,
          association_id,
          committee_id,
          user_id,
          role,
          voting_rights,
          start_date,
          end_date,
          status,
          created_at,
          updated_at
        )
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, datetime('now'), datetime('now'))
        `
      )
      .bind(
        id,
        associationId,
        committeeId,
        body.member_organization_id || body.user_id,
        body.role || "MEMBER",
        Number(body.voting_rights ?? 1),
        body.start_date || null,
        body.end_date || null,
        body.status || "ACTIVE"
      )
      .run();

    return { id };
  }

  async updateCommitteeMember(
    associationId: string,
    committeeId: string,
    memberId: string,
    body: any
  ) {
    await this.db
      .prepare(
        `
        UPDATE administration_committee_members
        SET user_id = ?,
            role = ?,
            voting_rights = ?,
            start_date = ?,
            end_date = ?,
            status = ?,
            updated_at = datetime('now')
        WHERE id = ?
          AND committee_id = ?
          AND association_id = ?
        `
      )
      .bind(
        body.member_organization_id || body.user_id,
        body.role || "MEMBER",
        Number(body.voting_rights ?? 1),
        body.start_date || null,
        body.end_date || null,
        body.status || "ACTIVE",
        memberId,
        committeeId,
        associationId
      )
      .run();

    return { id: memberId };
  }

  async removeCommitteeMember(
    associationId: string,
    committeeId: string,
    memberId: string
  ) {
    await this.db
      .prepare(
        `
        DELETE FROM administration_committee_members
        WHERE id = ?
          AND committee_id = ?
          AND association_id = ?
        `
      )
      .bind(memberId, committeeId, associationId)
      .run();

    return { id: memberId };
  }

  async listResolutions(associationId: string, committeeId: string) {
    return this.db
      .prepare(
        `
        SELECT
          r.*,
          mo.organization_name AS proposed_by_name,
          mo.membership_number AS proposed_by_membership_number
        FROM administration_committee_resolutions r
        LEFT JOIN member_organizations mo
          ON mo.id = r.proposed_by_member_id
        WHERE r.association_id = ?
          AND r.committee_id = ?
        ORDER BY r.created_at DESC
        `
      )
      .bind(associationId, committeeId)
      .all();
  }

  async addResolution(
    associationId: string,
    committeeId: string,
    body: any
  ) {
    const id = crypto.randomUUID();

    await this.db
      .prepare(
        `
        INSERT INTO administration_committee_resolutions (
          id,
          association_id,
          committee_id,
          resolution_number,
          title,
          description,
          resolution_type,
          proposed_by_member_id,
          proposed_date,
          effective_date,
          status,
          decision_notes,
          created_at,
          updated_at
        )
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, datetime('now'), datetime('now'))
        `
      )
      .bind(
        id,
        associationId,
        committeeId,
        String(body.resolution_number || "").trim().toUpperCase(),
        body.title,
        body.description || null,
        body.resolution_type || "GENERAL",
        body.proposed_by_member_id || null,
        body.proposed_date || null,
        body.effective_date || null,
        body.status || "DRAFT",
        body.decision_notes || null
      )
      .run();

    return { id };
  }

  async updateResolution(
    associationId: string,
    committeeId: string,
    resolutionId: string,
    body: any
  ) {
    await this.db
      .prepare(
        `
        UPDATE administration_committee_resolutions
        SET resolution_number = ?,
            title = ?,
            description = ?,
            resolution_type = ?,
            proposed_by_member_id = ?,
            proposed_date = ?,
            effective_date = ?,
            status = ?,
            decision_notes = ?,
            updated_at = datetime('now')
        WHERE id = ?
          AND committee_id = ?
          AND association_id = ?
        `
      )
      .bind(
        String(body.resolution_number || "").trim().toUpperCase(),
        body.title,
        body.description || null,
        body.resolution_type || "GENERAL",
        body.proposed_by_member_id || null,
        body.proposed_date || null,
        body.effective_date || null,
        body.status || "DRAFT",
        body.decision_notes || null,
        resolutionId,
        committeeId,
        associationId
      )
      .run();

    return { id: resolutionId };
  }

  async removeResolution(
    associationId: string,
    committeeId: string,
    resolutionId: string
  ) {
    await this.db
      .prepare(
        `
        DELETE FROM administration_committee_resolutions
        WHERE id = ?
          AND committee_id = ?
          AND association_id = ?
        `
      )
      .bind(resolutionId, committeeId, associationId)
      .run();

    return { id: resolutionId };
  }
}