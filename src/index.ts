import { Hono } from "hono";
import { cors } from "hono/cors";

// ================= AUTH =================
import authRoutes from "./modules/auth/auth.routes";

// ================= PLATFORM =================
import platformRoutes from "./modules/platform/platform.routes";
import associationCommandCenterRoutes from "./modules/association/command-center/associationCommandCenter.routes";
import activityCenterRoutes from "./modules/association/activity-center/activityCenter.routes";
import globalSearchRoutes from "./modules/search/globalSearch.routes";
import { DatabaseBackupsService } from "./modules/platform/database-backups/databaseBackups.service";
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

// ================= FINANCE =================
import { financeRoutes } from "./modules/finance/finance.routes";
import { auditRoutes as financeAuditRoutes } from "./modules/audit";

// CORE
import { coreRoutes } from "./modules/core/core.routes";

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

import { bootstrapPlatform } from "./platform/runtime";
import { referenceRoutes } from "./platform/services/reference";
import { countryRoutes } from "./platform/country";
import { locationRoutes } from "./platform/location";
import { currencyRoutes } from "./platform/currency";
import { timeZoneRoutes } from "./platform/timezone";
import { localeRoutes } from "./platform/locale";
import { languageRoutes } from "./platform/language";
import { signatoryRoutes } from "./modules/core/signatories";
import { bankAccountRoutes } from "./modules/core/bank-accounts";
import { taxRegistrationRoutes } from "./modules/core/tax-registrations";
import { coreDocumentRoutes } from "./modules/core/documents";
import { attachmentRoutes } from "./modules/core/attachments";
import { noteRoutes } from "./modules/core/notes";
import { timelineRoutes } from "./modules/core/timeline";
import { communicationRoutes } from "./modules/core/communications";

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
// ================= CORS =================
app.use(
  "*",
  cors({
    origin: [
      "http://localhost:5173",
      "http://127.0.0.1:5173",
      "https://allianceos.schinchela.com",
      "https://allianceos.pages.dev",
      "https://dfa52b46.allianceos.pages.dev",
    ],
    allowMethods: [
      "GET",
      "POST",
      "PUT",
      "PATCH",
      "DELETE",
      "OPTIONS",
    ],
    allowHeaders: [
      "Content-Type",
      "Authorization",
      "x-tenant-id",
      "x-user-id",
      "x-finance-tenant-id",
      "x-organization-id",
    ],
    credentials: true,
  }),
);

app.options("*", (c) => {
  return new Response(null, {
    status: 204,
    headers: {
      "Access-Control-Allow-Origin":
        c.req.header("Origin") ||
        "http://localhost:5173",
      "Access-Control-Allow-Methods":
        "GET,POST,PUT,PATCH,DELETE,OPTIONS",
      "Access-Control-Allow-Headers":
        "Content-Type, Authorization, x-tenant-id, x-user-id, x-finance-tenant-id, x-organization-id",
      "Access-Control-Allow-Credentials":
        "true",
    },
  });
});
// ================= TENANT MIDDLEWARE =================
app.use("*", async (c, next) => {
  bootstrapPlatform(c.env.DB);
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
// CORE PLATFORM SDK

app.route("/platform/reference", referenceRoutes);
app.route("/platform/country", countryRoutes);
app.route("/platform/location", locationRoutes);
app.route("/platform/currency", currencyRoutes);
app.route("/platform/timezone", timeZoneRoutes);
app.route("/platform/locale", localeRoutes);
app.route("/platform/language", languageRoutes);
app.route("/core/signatories", signatoryRoutes);
app.route("/core/bank-accounts", bankAccountRoutes);
app.route("/core/tax-registrations", taxRegistrationRoutes);
app.route("/core/documents", coreDocumentRoutes);
app.route("/core/attachments", attachmentRoutes);
app.route("/core/notes", noteRoutes);
app.route("/core/timeline", timelineRoutes);
app.route("/core/communications", communicationRoutes);


// COMMAND CENTER
app.route("/association/command-center", associationCommandCenterRoutes);
app.route("/association/activity-center", activityCenterRoutes);
app.route("/search", globalSearchRoutes);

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

// FINANCE
app.route("/finance", financeRoutes);

// FINANCE AUDIT — privileged governance workspace
app.route("/audit", financeAuditRoutes);

// CORE
app.route("/core", coreRoutes);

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
export default {
  fetch: app.fetch,

  async scheduled(
    _event: ScheduledEvent,
    env: {
      DB: any;
      STORAGE_BUCKET: any;
    },
    _ctx: ExecutionContext
  ) {
    try {
      const service = new DatabaseBackupsService(env);
      await service.runDueScheduledBackups();
    } catch (error) {
      console.error("[BACKUP CRON ERROR]", error);
    }
  },
};