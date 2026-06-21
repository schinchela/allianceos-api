type TimelineInput = {
  organizationId: string | null | undefined;
  eventType: string;
  eventTitle: string;
  eventDescription?: string | null;
  sourceModule?: string;
  sourceRecordId?: string | null;
  createdBy?: string | null;
};

export async function createTimelineEntry(
  db: D1Database,
  input: TimelineInput
) {
  if (!input.organizationId || !input.eventType || !input.eventTitle) {
    return;
  }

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
        created_by,
        created_at
      )
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, datetime('now'))
      `
    )
    .bind(
      `tl_${crypto.randomUUID()}`,
      input.organizationId,
      input.eventType,
      input.eventTitle,
      input.eventDescription || null,
      input.sourceModule || "membership",
      input.sourceRecordId || null,
      input.createdBy || null
    )
    .run();
}