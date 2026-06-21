export async function generateMembershipNumber(
  db: D1Database,
  associationId: string
) {
  const countResult = await db
    .prepare(
      `
      SELECT COUNT(*) as total
      FROM companies
      WHERE association_id = ?
      `
    )
    .bind(associationId)
    .first<{ total: number }>();

  const year = new Date().getFullYear();

  const sequence = String(
    Number(countResult?.total || 0) + 1
  ).padStart(4, "0");

  return `MEM-${year}-${sequence}`;
}

export async function createCompanyFromApplication(
  db: D1Database,
  associationId: string,
  application: any
) {
  const companyId = crypto.randomUUID();

  const membershipNumber =
    await generateMembershipNumber(
      db,
      associationId
    );

  await db
    .prepare(
      `
      INSERT INTO companies (
        id,
        association_id,

        membership_number,
        membership_category_id,

        company_name,
        trade_name,

        industry_category_id,
        industry_subcategory_id,
        industry_activity_id,

        incorporation_type,
        registration_number,
        gstin,
        pan,

        website,
        email,
        phone,

        turnover_amount,
        employee_count,

        address_line_1,
        address_line_2,
        city,
        state,
        country,
        postal_code,

        joined_date,
        status,

        created_at,
        updated_at
      )
      VALUES (
        ?,?,
        ?,?,
        ?,?,
        ?,?,?,
        ?,?,?,?,
        ?,?,?,
        ?,?,
        ?,?,
        ?,?,?,?,?,?,
        date('now'),
        'ACTIVE',
        datetime('now'),
        datetime('now')
      )
      `
    )
    .bind(
      companyId,
      associationId,

      membershipNumber,
      application.membership_category_id,

      application.organization_name,
      application.trade_name,

      application.industry_category_id,
      application.industry_subcategory_id,
      application.industry_activity_id,

      application.incorporation_type,
      application.registration_number,
      application.gstin,
      application.pan,

      application.website,
      application.email,
      application.phone,

      application.turnover_amount,
      application.employee_count,

      application.address_line_1,
      application.address_line_2,
      application.city,
      application.state,
      application.country,
      application.postal_code
    )
    .run();

  return {
    companyId,
    membershipNumber,
  };
}

export async function createPrimaryContact(
  db: D1Database,
  companyId: string,
  application: any
) {
  if (!application.contact_person_name) {
    return null;
  }

  const contactId = crypto.randomUUID();

  await db
    .prepare(
      `
      INSERT INTO member_contacts (
        id,
        organization_id,

        contact_type,

        first_name,
        designation,

        email,
        mobile,

        is_primary,
        status,

        created_at,
        updated_at
      )
      VALUES (
        ?,?,
        'PRIMARY',
        ?,?,
        ?,?,
        1,
        'ACTIVE',
        datetime('now'),
        datetime('now')
      )
      `
    )
    .bind(
      contactId,
      companyId,

      application.contact_person_name,
      application.contact_person_designation,

      application.contact_person_email,
      application.contact_person_phone
    )
    .run();

  return contactId;
}

export async function createInitialRenewal(
  db: D1Database,
  associationId: string,
  companyId: string,
  membershipCategoryId?: string | null
){
  if (!membershipCategoryId) {
    return null;
  }

  const category = await db
    .prepare(
      `
      SELECT
        entrance_fee,
        annual_subscription
      FROM membership_categories
      WHERE id = ?
      `
    )
    .bind(membershipCategoryId)
    .first<any>();

  const amountDue =
    Number(category?.entrance_fee || 0) +
    Number(category?.annual_subscription || 0);

  const renewalId = crypto.randomUUID();

  const year = String(
    new Date().getFullYear()
  );

  await db
    .prepare(
      `
      INSERT INTO membership_renewals (
        id,
        association_id,
        company_id,

        renewal_year,
        due_date,

        amount_due,
        amount_paid,

        status,

        created_at,
        updated_at
      )
      VALUES (
        ?,?,
        ?,
        ?,
        date('now','+30 day'),
        ?,
        0,
        'DUE',
        datetime('now'),
        datetime('now')
      )
      `
    )
    .bind(
      renewalId,
      associationId,
      companyId,
      year,
      amountDue
    )
    .run();

  return renewalId;
}

export async function createTimelineEntry(
  db: D1Database,
  organizationId: string,
  title: string,
  description: string,
  sourceRecordId?: string
) {
  const timelineId = crypto.randomUUID();

  await db
    .prepare(
      `
      INSERT INTO member_timeline (
        id,
        organization_id,

        event_type,
        event_title,
        event_description,

        source_module,
        source_record_id,

        created_at
      )
      VALUES (
        ?,
        ?,
        'APPLICATION',
        ?,
        ?,
        'membership',
        ?,
        datetime('now')
      )
      `
    )
    .bind(
      timelineId,
      organizationId,
      title,
      description,
      sourceRecordId || null
    )
    .run();

  return timelineId;
}