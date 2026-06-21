export type EmployeeDocumentStatus =
  | "PENDING"
  | "SUBMITTED"
  | "VERIFIED"
  | "REJECTED"
  | "EXPIRED";

export type EmployeeDocumentInput = {
  employeeId: string;
  documentType: string;
  documentName: string;
  documentNumber?: string | null;
  issueDate?: string | null;
  expiryDate?: string | null;
  fileUrl?: string | null;
  fileName?: string | null;
  fileType?: string | null;
  fileSize?: number | null;
  status?: EmployeeDocumentStatus;
  verificationNotes?: string | null;
  remarks?: string | null;
};

function nowIso(): string {
  return new Date().toISOString();
}

function text(value: unknown): string {
  return String(value ?? "").trim();
}

function nullableText(value: unknown): string | null {
  const valueText = text(value);
  return valueText ? valueText : null;
}

function numberOrNull(value: unknown): number | null {
  if (value === null || value === undefined || value === "") return null;
  const n = Number(value);
  return Number.isFinite(n) ? n : null;
}

function validateInput(input: EmployeeDocumentInput): void {
  if (!text(input.employeeId)) {
    throw new Error("Employee is required.");
  }

  if (!text(input.documentType)) {
    throw new Error("Document type is required.");
  }

  if (!text(input.documentName)) {
    throw new Error("Document name is required.");
  }
}

export class EmployeeDocumentsService {
  constructor(private readonly db: D1Database) {}

  async list(associationId: string) {
    return await this.db
      .prepare(
        `
        SELECT
          d.*,
          e.employee_number,
          e.display_name AS employee_name
        FROM hr_employee_documents d
        JOIN hr_employees e
          ON e.id = d.employee_id
        WHERE d.association_id = ?
        ORDER BY d.created_at DESC
        `
      )
      .bind(associationId)
      .all();
  }

  async listByEmployee(associationId: string, employeeId: string) {
    return await this.db
      .prepare(
        `
        SELECT
          d.*,
          e.employee_number,
          e.display_name AS employee_name
        FROM hr_employee_documents d
        JOIN hr_employees e
          ON e.id = d.employee_id
        WHERE d.association_id = ?
          AND d.employee_id = ?
        ORDER BY d.created_at DESC
        `
      )
      .bind(associationId, employeeId)
      .all();
  }

  async getById(associationId: string, id: string) {
    return await this.db
      .prepare(
        `
        SELECT
          d.*,
          e.employee_number,
          e.display_name AS employee_name
        FROM hr_employee_documents d
        JOIN hr_employees e
          ON e.id = d.employee_id
        WHERE d.association_id = ?
          AND d.id = ?
        LIMIT 1
        `
      )
      .bind(associationId, id)
      .first();
  }

  async create(associationId: string, input: EmployeeDocumentInput) {
    validateInput(input);

    const id = `emp_doc_${crypto.randomUUID()}`;
    const timestamp = nowIso();

    await this.db
      .prepare(
        `
        INSERT INTO hr_employee_documents (
          id,
          association_id,
          employee_id,
          document_type,
          document_name,
          document_number,
          issue_date,
          expiry_date,
          file_url,
          file_name,
          file_type,
          file_size,
          status,
          verification_notes,
          remarks,
          created_at,
          updated_at
        )
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        `
      )
      .bind(
        id,
        associationId,
        input.employeeId,
        text(input.documentType),
        text(input.documentName),
        nullableText(input.documentNumber),
        nullableText(input.issueDate),
        nullableText(input.expiryDate),
        nullableText(input.fileUrl),
        nullableText(input.fileName),
        nullableText(input.fileType),
        numberOrNull(input.fileSize),
        input.status || "PENDING",
        nullableText(input.verificationNotes),
        nullableText(input.remarks),
        timestamp,
        timestamp
      )
      .run();

    return await this.getById(associationId, id);
  }

  async update(associationId: string, id: string, input: EmployeeDocumentInput) {
    validateInput(input);

    const existing = await this.getById(associationId, id);

    if (!existing) {
      throw new Error("Employee document not found.");
    }

    await this.db
      .prepare(
        `
        UPDATE hr_employee_documents
        SET
          employee_id = ?,
          document_type = ?,
          document_name = ?,
          document_number = ?,
          issue_date = ?,
          expiry_date = ?,
          file_url = ?,
          file_name = ?,
          file_type = ?,
          file_size = ?,
          status = ?,
          verification_notes = ?,
          remarks = ?,
          updated_at = ?
        WHERE association_id = ?
          AND id = ?
        `
      )
      .bind(
        input.employeeId,
        text(input.documentType),
        text(input.documentName),
        nullableText(input.documentNumber),
        nullableText(input.issueDate),
        nullableText(input.expiryDate),
        nullableText(input.fileUrl),
        nullableText(input.fileName),
        nullableText(input.fileType),
        numberOrNull(input.fileSize),
        input.status || "PENDING",
        nullableText(input.verificationNotes),
        nullableText(input.remarks),
        nowIso(),
        associationId,
        id
      )
      .run();

    return await this.getById(associationId, id);
  }

  async changeStatus(
    associationId: string,
    id: string,
    status: EmployeeDocumentStatus,
    actorId: string | null,
    verificationNotes?: string | null
  ) {
    const existing = await this.getById(associationId, id);

    if (!existing) {
      throw new Error("Employee document not found.");
    }

    const verifiedAt = status === "VERIFIED" ? nowIso() : null;
    const verifiedBy = status === "VERIFIED" ? actorId : null;

    await this.db
      .prepare(
        `
        UPDATE hr_employee_documents
        SET
          status = ?,
          verification_notes = ?,
          verified_at = ?,
          verified_by = ?,
          updated_at = ?
        WHERE association_id = ?
          AND id = ?
        `
      )
      .bind(
        status,
        nullableText(verificationNotes),
        verifiedAt,
        verifiedBy,
        nowIso(),
        associationId,
        id
      )
      .run();

    return await this.getById(associationId, id);
  }

  async delete(associationId: string, id: string) {
    const existing = await this.getById(associationId, id);

    if (!existing) {
      throw new Error("Employee document not found.");
    }

    await this.db
      .prepare(
        `
        DELETE FROM hr_employee_documents
        WHERE association_id = ?
          AND id = ?
        `
      )
      .bind(associationId, id)
      .run();

    return { success: true };
  }
}