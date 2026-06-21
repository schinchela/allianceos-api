import { Hono } from "hono";

type AppBindings = {
  DB: D1Database;
};

const routes = new Hono<{ Bindings: AppBindings }>();

function getAssociationId(c: any) {
  return c.get("tenantId") || c.req.header("x-tenant-id") || "assoc_utkal_chamber";
}

routes.get("/:offerId", async (c) => {
  const associationId = getAssociationId(c);
  const offerId = c.req.param("offerId");

  const offer = await c.env.DB
    .prepare(`
      SELECT
        o.*,
        c.display_name AS candidate_name,
        c.email,
        jo.job_title,
        jo.location,
        d.department_name,
        et.type_name AS employment_type_name
      FROM hr_offers o
      JOIN hr_candidates c
        ON c.id = o.candidate_id
        AND c.association_id = o.association_id
      JOIN hr_job_openings jo
        ON jo.id = o.job_opening_id
        AND jo.association_id = o.association_id
      LEFT JOIN hr_departments d
        ON d.id = jo.department_id
        AND d.association_id = jo.association_id
      LEFT JOIN hr_employment_types et
        ON et.id = jo.employment_type_id
        AND et.association_id = jo.association_id
      WHERE o.association_id = ?
      AND o.id = ?
      LIMIT 1
    `)
    .bind(associationId, offerId)
    .first<any>();

  if (!offer) {
    return c.json({ success: false, error: "Offer not found" }, 404);
  }

  const html = `<!doctype html>
<html>
<head>
  <meta charset="utf-8" />
  <title>Offer Letter - ${offer.offer_number}</title>
  <style>
    body { font-family: Arial, sans-serif; color: #0f172a; padding: 48px; line-height: 1.7; }
    .header { border-bottom: 2px solid #0f172a; padding-bottom: 20px; margin-bottom: 32px; }
    .company { font-size: 28px; font-weight: 900; }
    .muted { color: #64748b; font-size: 13px; }
    h1 { font-size: 24px; margin-top: 28px; }
    .box { background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 12px; padding: 18px; margin: 24px 0; }
    .row { display: flex; justify-content: space-between; border-bottom: 1px solid #e2e8f0; padding: 8px 0; }
    .label { color: #64748b; font-weight: 700; }
    .value { font-weight: 900; }
    .signature { margin-top: 72px; display: flex; justify-content: space-between; }
    @media print { button { display: none; } body { padding: 32px; } }
  </style>
</head>
<body>
  <button onclick="window.print()" style="float:right;padding:10px 16px;border-radius:10px;background:#0f172a;color:white;font-weight:800;border:0;">
    Print / Save as PDF
  </button>

  <div class="header">
    <div class="company">AllianceOS</div>
    <div class="muted">Offer Letter</div>
  </div>

  <div class="muted">Offer No: ${escapeHtml(offer.offer_number)}</div>
  <div class="muted">Date: ${new Date().toLocaleDateString("en-IN")}</div>

  <h1>Offer of Employment</h1>

  <p>Dear <strong>${escapeHtml(offer.candidate_name)}</strong>,</p>

  <p>
    We are pleased to offer you the position of
    <strong>${escapeHtml(offer.job_title)}</strong>
    ${offer.department_name ? `in the <strong>${escapeHtml(offer.department_name)}</strong> department` : ""}
    subject to the terms and conditions of employment.
  </p>

  <div class="box">
    <div class="row">
      <div class="label">Position</div>
      <div class="value">${escapeHtml(offer.job_title)}</div>
    </div>
    <div class="row">
      <div class="label">Employment Type</div>
      <div class="value">${escapeHtml(offer.employment_type_name || "Not specified")}</div>
    </div>
    <div class="row">
      <div class="label">Location</div>
      <div class="value">${escapeHtml(offer.location || "Not specified")}</div>
    </div>
    <div class="row">
      <div class="label">Joining Date</div>
      <div class="value">${escapeHtml(offer.joining_date || "To be confirmed")}</div>
    </div>
    <div class="row">
      <div class="label">Annual CTC</div>
      <div class="value">Rs. ${Number(offer.offered_ctc || 0).toLocaleString("en-IN")}</div>
    </div>
  </div>

  <p>
    This offer is subject to successful completion of joining formalities,
    document verification, background checks where applicable, and acceptance
    of company policies.
  </p>

  <p>
    Please confirm your acceptance of this offer as per the instructions shared
    by the HR team.
  </p>

  <p>We look forward to welcoming you.</p>

  <div class="signature">
    <div>
      <strong>Authorized Signatory</strong><br />
      HR Department
    </div>
    <div>
      <strong>Candidate Acceptance</strong><br />
      ${escapeHtml(offer.candidate_name)}
    </div>
  </div>
</body>
</html>`;

  return new Response(html, {
    headers: {
      "Content-Type": "text/html; charset=utf-8",
    },
  });
});

function escapeHtml(value: any) {
  return String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

export default routes;