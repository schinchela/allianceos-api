import { Hono } from "hono";

//RECRUITMENT
import jobOpeningsRoutes from "./recruitment/job-openings/jobOpenings.routes";

// SETTINGS
import departmentsRoutes from "./settings/departments.routes";
import designationsRoutes from "./settings/designations.routes";
import employmentTypesRoutes from "./settings/employmentTypes.routes";
import leaveTypesRoutes from "./settings/leaveTypes.routes";
import holidaysRoutes from "./settings/holidays.routes";
import shiftsRoutes from "./settings/shifts.routes";
import attendanceRulesRoutes from "./settings/attendanceRules.routes";

// EMPLOYEES
import employeesRoutes from "./employees/employees.routes";
import employeeDocumentsRoutes from "./employees/employeeDocuments.routes";
import hrAssetsRoutes from "./assets/hrAssets.routes";
import hrEmployeeExitsRoutes from "./exits/hrEmployeeExits.routes";
import hrFinalSettlementsRoutes from "./final-settlements/hrFinalSettlements.routes";
import candidatesRoutes from "./recruitment/candidates/candidates.routes";
import applicationsRoutes from "./recruitment/applications/applications.routes";
import interviewsRoutes from "./recruitment/interviews/interviews.routes";
import offersRoutes from "./recruitment/offers/offers.routes";
import joiningTrackerRoutes from "./recruitment/joining-tracker/joiningTracker.routes";
import recruitmentDashboardRoutes from "./recruitment/dashboard/recruitmentDashboard.routes";
import offerLetterPdfRoutes from "./recruitment/offer-letter/offerLetterPdf.routes";
import recruitmentReportsRoutes from "./recruitment/reports/recruitmentReports.routes";
import recruitmentEmailTemplatesRoutes from "./recruitment/email-templates/emailTemplates.routes";
import performanceRoutes from "./performance/performance.routes";
import managerReviewsRoutes from "./performance/managerReviews.routes";
import hrReviewsRoutes from "./performance/hrReviews.routes";
import trainingRoutes from "./training/training.routes";
import calibrationRoutes from "./performance/calibration.routes";
import developmentPlansRoutes from "./performance/developmentPlans.routes";
import skillsRoutes from "./skill-matrix/skills.routes";
import employeeSkillsRoutes from "./skill-matrix/employeeSkills.routes";
import skillAssessmentsRoutes from "./skill-matrix/skillAssessments.routes";
import trainingProgramSkillsRoutes from "./training/trainingProgramSkills.routes";
import reportingHierarchyRoutes from "./org-chart/reportingHierarchy.routes";
import skillGapRoutes from "./skill-matrix/skillGap.routes";

// ATTENDANCE
import attendanceRoutes from "./attendance/attendance.routes";
import attendanceCorrectionsRoutes from "./attendance/attendanceCorrections.routes";
import attendanceAuditRoutes from "./attendance/attendanceAudit.routes";
import attendanceDashboardRoutes from "./attendance/attendanceDashboard.routes";

//PAYROLL
import { salaryComponentsRoutes, salaryStructuresRoutes, employeeSalaryAssignmentsRoutes, payrollPeriodsRoutes, payrollRunsRoutes, payslipsRoutes, payrollApprovalsRoutes, payslipPrintRoutes} from "./payroll";

// LEAVE
import leaveRequestsRoutes from "./leave/leaveRequests.routes";
import leaveBalancesRoutes from "./leave/leaveBalances.routes";

// EMPLOYEE SHIFTS
import employeeShiftsRoutes from "./employee-shifts/employeeShifts.routes";

// BIOMETRICS
import { biometricDevicesRoutes, employeeBiometricsRoutes, biometricLogsRoutes, biometricSyncHistoryRoutes, biometricAttendanceProcessorRoutes,} from "./biometrics";

type AppBindings = {
  DB: D1Database;
};

type AppVariables = {
  tenantId?: string;
  userId?: string;
};

const hrmRoutes = new Hono<{
  Bindings: AppBindings;
  Variables: AppVariables;
}>();

// SETTINGS ROUTES
hrmRoutes.route("/settings/departments", departmentsRoutes);
hrmRoutes.route("/settings/designations", designationsRoutes);
hrmRoutes.route("/settings/employment-types", employmentTypesRoutes);
hrmRoutes.route("/settings/leave-types", leaveTypesRoutes);
hrmRoutes.route("/settings/holidays", holidaysRoutes);
hrmRoutes.route("/settings/shifts", shiftsRoutes);
hrmRoutes.route("/settings/attendance-rules", attendanceRulesRoutes);

//RECRUITMENT
hrmRoutes.route("/recruitment/job-openings", jobOpeningsRoutes);

// EMPLOYEES
hrmRoutes.route("/employees", employeesRoutes);
hrmRoutes.route("/employee-documents", employeeDocumentsRoutes);
hrmRoutes.route("/assets", hrAssetsRoutes);
hrmRoutes.route("/employee-exits", hrEmployeeExitsRoutes);
hrmRoutes.route("/final-settlements", hrFinalSettlementsRoutes);
hrmRoutes.route("/recruitment/candidates", candidatesRoutes);
hrmRoutes.route("/recruitment/applications", applicationsRoutes);
hrmRoutes.route("/recruitment/interviews", interviewsRoutes);
hrmRoutes.route("/recruitment/offers", offersRoutes);
hrmRoutes.route("/recruitment/joining-tracker", joiningTrackerRoutes);
hrmRoutes.route("/recruitment/dashboard", recruitmentDashboardRoutes);
hrmRoutes.route("/recruitment/offer-letter", offerLetterPdfRoutes);
hrmRoutes.route("/recruitment/reports", recruitmentReportsRoutes);
hrmRoutes.route("/recruitment/email-templates", recruitmentEmailTemplatesRoutes);
hrmRoutes.route("/performance", performanceRoutes);
hrmRoutes.route("/performance/manager-reviews", managerReviewsRoutes);
hrmRoutes.route("/performance/hr-reviews", hrReviewsRoutes);
hrmRoutes.route("/training", trainingRoutes);
hrmRoutes.route("/performance/calibration", calibrationRoutes);
hrmRoutes.route("/performance/development-plans", developmentPlansRoutes);
hrmRoutes.route("/skill-matrix/skills", skillsRoutes);
hrmRoutes.route("/skill-matrix/employee-skills", employeeSkillsRoutes);
hrmRoutes.route("/skill-matrix/skill-assessments",skillAssessmentsRoutes);
hrmRoutes.route("/training/program-skills", trainingProgramSkillsRoutes);
hrmRoutes.route("/org-chart/reporting", reportingHierarchyRoutes);
hrmRoutes.route("/skill-matrix/skill-gap", skillGapRoutes);



// ATTENDANCE
hrmRoutes.route("/attendance", attendanceRoutes);
hrmRoutes.route("/attendance-corrections", attendanceCorrectionsRoutes);
hrmRoutes.route("/attendance-audit", attendanceAuditRoutes);
hrmRoutes.route("/attendance-dashboard", attendanceDashboardRoutes);

// LEAVE
hrmRoutes.route("/leave-requests", leaveRequestsRoutes);
hrmRoutes.route("/leave", leaveRequestsRoutes);
hrmRoutes.route("/leave-balances", leaveBalancesRoutes);

// EMPLOYEE SHIFTS
hrmRoutes.route("/employee-shifts", employeeShiftsRoutes);

//PAYROLL
hrmRoutes.route("/payroll/salary-components", salaryComponentsRoutes);
hrmRoutes.route("/payroll/salary-structures", salaryStructuresRoutes);
hrmRoutes.route("/payroll/employee-salary-assignments", employeeSalaryAssignmentsRoutes);  
hrmRoutes.route("/payroll/periods", payrollPeriodsRoutes);
hrmRoutes.route("/payroll/runs", payrollRunsRoutes);
hrmRoutes.route("/payroll/payslips", payslipsRoutes);
hrmRoutes.route("/payroll/approvals", payrollApprovalsRoutes);
hrmRoutes.route("/payroll/payslips", payslipPrintRoutes);


// BIOMETRIC DEVICES
hrmRoutes.route("/biometric-devices", biometricDevicesRoutes);
hrmRoutes.route("/employee-biometrics", employeeBiometricsRoutes);
hrmRoutes.route("/biometric-logs", biometricLogsRoutes);
hrmRoutes.route("/biometric-sync-history", biometricSyncHistoryRoutes);
hrmRoutes.route("/biometric-logs", biometricAttendanceProcessorRoutes);

export default hrmRoutes;