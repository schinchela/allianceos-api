import { Hono } from "hono";
import { cors } from "hono/cors";

// ================= AUTH =================
import authRoutes from "./modules/auth/auth.routes";

// ================= PLATFORM =================
import platformRoutes from "./modules/platform/platform.routes";

// ================= COMPANIES =================
import companiesRoutes from "./modules/companies/companies.routes";
import company360Routes from "./modules/companies/company360.routes";
import companySegmentsRoutes from "./modules/companies/companySegments.routes";
import incorporationTypesRoutes from "./modules/companies/incorporation-types.routes";

// ================= MEMBERSHIP =================
import membershipCategoryRoutes from "./modules/membership/membership.categories.routes";
import membershipRenewalsRoutes from "./modules/membership/membership.renewals.routes";
import memberDocumentsRoutes from "./modules/membership/member.documents.routes";
import memberCommunicationsRoutes from "./modules/membership/member.communications.routes";
import memberContactsRoutes from "./modules/membership/member.contacts.routes";
import memberNotesRoutes from "./modules/membership/member.notes.routes";
import membershipApplicationsRoutes from "./modules/membership/membership.applications.routes";
import memberSegmentsRoutes from "./modules/membership/member-segments.routes";
import communicationsCenterRoutes from "./modules/membership/communications-center.routes";
import documentComplianceRoutes from "./modules/membership/document-compliance.routes";
import renewalCenterRoutes from "./modules/membership/membership.renewal-center.routes";
import membershipReportsRoutes from "./modules/membership/reports.routes";
import documentTypesRoutes from "./modules/membership/documentTypes.routes";
import renewalRulesRoutes from "./modules/membership/renewalRules.routes";
import communicationDefaultsRoutes from "./modules/membership/communicationDefaults.routes";
import memberNumberingRulesRoutes from "./modules/membership/memberNumberingRules.routes";
import applicationWorkflowRoutes from "./modules/membership/applicationWorkflow.routes";
import applicationDocumentsRoutes from "./modules/membership/applications/applicationDocuments.routes";
import applicationNotesRoutes from "./modules/membership/applications/applicationNotes.routes";
import applicationTimelineRoutes from "./modules/membership/applications/applicationTimeline.routes";

// ================= COMMUNICATIONS =================
import communicationTemplatesRoutes from "./modules/communications/communicationTemplates.routes";
import communicationDeliveryLogsRoutes from "./modules/communications/communicationDeliveryLogs.routes";
import communicationProvidersRoutes from "./modules/communications/communicationProviders.routes";

// ================= INDUSTRY =================
import industryCategoriesRoutes from "./modules/industry/industry.categories.routes";
import industrySubcategoriesRoutes from "./modules/industry/industry.subcategories.routes";
import industryActivitiesRoutes from "./modules/industry/industry.activities.routes";

// ================= EXPERT MEMBERS =================
import expertMembersRoutes from "./modules/expert-members/expert-members.routes";

// ================= PUBLIC =================
import publicMembershipApplicationRoutes from "./modules/public/publicMembershipApplication.routes";
import careersRoutes from "./modules/public/careers.routes";

// ================= HRM =================
import hrmRoutes from "./modules/hrm/hrm.routes";

// ================= FILES =================
import fileStorageRoutes from "./shared/storage/routes/fileStorage.routes";

// ================= ADMIN =================
import workflowDesignerRoutes from "./modules/administration/workflows/workflowDesigner.routes";

// ================= ESCALATION =================
import { escalationRoutes } from "./modules/platform/escalation/escalation.routes";

// ================= COMMITTEES =================
import committeesRoutes from "./modules/administration/committees/committees.routes";
import administrationSettingsRoutes from "./modules/administration/settings/administrationSettings.routes";
import delegationRoutes from "./modules/administration/delegation/delegation.routes";
import approvalEngineRoutes from "./modules/administration/approval-engine/approvalEngine.routes";
import auditRoutes from "./modules/administration/audit/audit.routes";

// ================= TYPES =================
type Bindings = {
  DB: D1Database;
  JWT_SECRET: string;
  STORAGE_BUCKET: R2Bucket;
};

type Variables = {
  tenantId: string;
  associationId: string;
  userId?: string;
};

// ================= APP =================
const app = new Hono<{ Bindings: Bindings; Variables: Variables }>();

// ================= CORS =================
app.use(
  "*",
  cors({
    origin: [
      "http://localhost:5173",
      "http://127.0.0.1:5173",
      "https://allianceos.schinchela.com",
    ],
    allowMethods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allowHeaders: ["Content-Type", "Authorization", "x-tenant-id", "x-user-id"],
    credentials: true,
  })
);
app.options("*", (c) => {
  return new Response(null, {
    status: 204,
    headers: {
      "Access-Control-Allow-Origin": c.req.header("Origin") || "http://localhost:5173",
      "Access-Control-Allow-Methods": "GET,POST,PUT,PATCH,DELETE,OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type, Authorization, x-tenant-id, x-user-id",
      "Access-Control-Allow-Credentials": "true",
    },
  });
});
// ================= TENANT MIDDLEWARE =================
app.use("*", async (c, next) => {
  const tenantId =
    c.req.header("x-tenant-id") || "default_tenant";

  c.set("tenantId", tenantId);
  c.set("associationId", tenantId);

  await next();
});

// ================= ROOT =================
app.get("/", (c) => {
  return c.json({
    application: "AllianceOS",
    status: "running",
  });
});

// ================= ROUTES =================

// AUTH
app.route("/auth", authRoutes);

// PLATFORM
app.route("/platform", platformRoutes);
app.get("/platform/dashboard", async (c) => {
  return c.json({
    success: true,
    data: {
      associations: 0,
      users: 0,
      modules: 0,
      auditLogs: 0,
      status: "ready",
    },
  });
});

// COMPANIES
app.route("/companies", companiesRoutes);
app.route("/companies", company360Routes);
app.route("/companies/segments", companySegmentsRoutes);
app.route("/incorporation-types", incorporationTypesRoutes);

// MEMBERSHIP
app.route("/membership/categories", membershipCategoryRoutes);
app.route("/membership/renewals", membershipRenewalsRoutes);
app.route("/membership/documents", memberDocumentsRoutes);
app.route("/membership/communications", memberCommunicationsRoutes);
app.route("/membership/contacts", memberContactsRoutes);
app.route("/membership/notes", memberNotesRoutes);
app.route("/membership/applications", membershipApplicationsRoutes);
app.route("/membership/segments", memberSegmentsRoutes);
app.route("/membership/communications-center", communicationsCenterRoutes);
app.route("/membership/document-compliance", documentComplianceRoutes);
app.route("/membership/renewal-center", renewalCenterRoutes);
app.route("/membership/reports", membershipReportsRoutes);
app.route("/membership/document-types", documentTypesRoutes);
app.route("/membership/renewal-rules", renewalRulesRoutes);
app.route("/membership/communication-defaults", communicationDefaultsRoutes);
app.route("/membership/member-numbering-rules", memberNumberingRulesRoutes);
app.route("/membership/application-workflow", applicationWorkflowRoutes);
app.route("/membership/application-documents", applicationDocumentsRoutes);
app.route("/membership/application-notes", applicationNotesRoutes);
app.route("/membership/application-timeline", applicationTimelineRoutes);

// COMMUNICATIONS
app.route("/communications/templates", communicationTemplatesRoutes);
app.route("/communications/delivery-logs", communicationDeliveryLogsRoutes);
app.route("/communications/providers", communicationProvidersRoutes);

// INDUSTRY
// INDUSTRY
app.route("/industry/categories", industryCategoriesRoutes);
app.route("/industry/subcategories", industrySubcategoriesRoutes);
app.route("/industry/activities", industryActivitiesRoutes);
// EXPERT MEMBERS
app.route("/expert-members", expertMembersRoutes);

// PUBLIC
app.route("/public/membership-application", publicMembershipApplicationRoutes);
app.route("/public/careers", careersRoutes);

// HRM
app.route("/hrm", hrmRoutes);

// FILES
app.route("/files", fileStorageRoutes);

// ADMIN
app.route("/administration/workflows", workflowDesignerRoutes);

// ESCALATION (IMPORTANT)
app.route("/platform/escalation", escalationRoutes);

// COMMITTEES
app.route("/administration/committees", committeesRoutes);
app.route("/administration/settings", administrationSettingsRoutes);
app.route("/administration/delegation", delegationRoutes);
app.route("/administration/approval-engine", approvalEngineRoutes);
app.route("/administration/audit", auditRoutes);

// ================= EXPORT =================
export default app;