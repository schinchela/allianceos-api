import { Hono } from "hono";
import { PayslipPdfService } from "./payslipPdf.service";
import { FileMetadataService } from "../../../shared/storage/services/fileMetadata.service";
import { FileStorageService } from "../../../shared/storage/FileStorageService";
import { R2StorageProvider } from "../../../shared/storage/providers/R2StorageProvider";

type AppBindings = {
  DB: D1Database;
  STORAGE_BUCKET: R2Bucket;
};

const router = new Hono<{
  Bindings: AppBindings;
}>();

function getAssociationId(c: any): string {
  const associationId =
    c.get("tenantId") ||
    c.req.header("x-tenant-id") ||
    c.req.query("tenantId");

  if (!associationId) {
    throw new Error("Association context is required.");
  }

  return associationId;
}

function getActorId(c: any): string | null {
  return c.get("userId") || c.req.header("x-user-id") || null;
}

router.post("/:id/generate", async (c) => {
  try {
    const associationId = getAssociationId(c);
    const actorId = getActorId(c);
    const id = c.req.param("id");

    const payslip = await c.env.DB.prepare(
      `
      SELECT
        p.*,
        e.employee_number,
        e.display_name AS employee_name,
        e.email,
        pr.run_name,
        pp.period_name,
        pp.payroll_year,
        pp.payroll_month
      FROM hr_payslips p
      JOIN hr_employees e
        ON e.id = p.employee_id
      JOIN hr_payroll_runs pr
        ON pr.id = p.payroll_run_id
      JOIN hr_payroll_periods pp
        ON pp.id = pr.payroll_period_id
      WHERE p.association_id = ?
        AND p.id = ?
      LIMIT 1
      `
    )
      .bind(associationId, id)
      .first<any>();

    if (!payslip) {
      return c.json(
        {
          success: false,
          error: "Payslip not found.",
        },
        404
      );
    }

    const componentsResult = await c.env.DB.prepare(
      `
      SELECT *
      FROM hr_payroll_run_components
      WHERE association_id = ?
        AND payroll_run_detail_id = ?
      ORDER BY component_type ASC, component_name ASC
      `
    )
      .bind(associationId, payslip.payroll_run_detail_id)
      .all<any>();

    const pdfService = new PayslipPdfService();

    const pdfBytes = await pdfService.generatePayslipPdf({
      ...payslip,
      components: componentsResult.results || [],
    });

    const metadataService = new FileMetadataService(c.env.DB);
    const provider = new R2StorageProvider(c.env.STORAGE_BUCKET);
    const fileStorage = new FileStorageService(metadataService, provider, "R2");

    const fileName = `Payslip-${payslip.employee_number || "employee"}-${
      payslip.payroll_year || "year"
    }-${payslip.payroll_month || "month"}.pdf`;

    const storedFile = await fileStorage.upload({
      associationId,
      moduleName: "HR",
      entityType: "PAYSLIP",
      entityId: id,
      originalFileName: fileName,
      mimeType: "application/pdf",
      fileSize: pdfBytes.byteLength,
      uploadedBy: actorId,
      file: new Uint8Array(pdfBytes).buffer,
    });

    await c.env.DB.prepare(
      `
      UPDATE hr_payslips
      SET
        file_storage_id = ?,
        status = CASE
          WHEN status = 'GENERATED' THEN 'DOWNLOADED'
          ELSE status
        END,
        downloaded_at = COALESCE(downloaded_at, ?),
        updated_at = ?
      WHERE association_id = ?
        AND id = ?
      `
    )
      .bind(
        storedFile?.id || null,
        new Date().toISOString(),
        new Date().toISOString(),
        associationId,
        id
      )
      .run();

    return c.json({
      success: true,
      data: {
        file: storedFile,
      },
    });
  } catch (error: any) {
    return c.json(
      {
        success: false,
        error: error.message || "Failed to generate payslip PDF.",
      },
      400
    );
  }
});

export default router;