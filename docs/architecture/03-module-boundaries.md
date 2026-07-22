# AllianceOS Module Boundaries

**Document:** Module Boundaries
**Version:** 1.0
**Status:** Draft
**Owner:** AllianceOS Architecture Team

---

# 1. Purpose

This document defines the ownership boundaries for every AllianceOS module.

A business capability shall have exactly one owning module.

No module shall duplicate another module's responsibility.

Module boundaries are architectural contracts and shall not be violated without an approved Architecture Decision Record (ADR).

---

# 2. Ownership Principles

## MB-001

Each business domain has one owner.

## MB-002

Only the owning module may modify its business data.

## MB-003

Other modules shall access data through APIs or Business Events.

## MB-004

Modules shall remain independently deployable wherever practical.

## MB-005

Shared functionality belongs in Platform, not in application modules.

---

# 3. Platform

## Owns

* Authentication
* Authorization
* Users
* Roles
* Permissions
* Tenant Management
* Licensing
* Audit Framework
* Notification Framework
* Approval Framework
* File Storage
* Global Settings
* System Configuration

## Does Not Own

* Accounting
* Inventory
* Employees
* Members
* CRM Data
* Payroll
* Projects

---

# 4. Finance

## Owns

* Chart of Accounts
* Financial Years
* Accounting Periods
* Voucher Types
* Journals
* Vouchers
* Ledger
* Trial Balance
* General Ledger
* Bank Reconciliation
* Budgets
* Fixed Assets
* GST Accounting
* TDS Accounting
* Financial Statements

## Does Not Own

* Inventory Quantities
* Employee Records
* Customer Records
* Member Records
* Stock Valuation Source Data
* Payroll Calculations

Finance is the **system of record for accounting**.

Only Finance may create accounting entries.

---

# 5. Inventory

## Owns

* Warehouses
* Items
* Stock
* Batches
* Serials
* Stock Transfers
* Goods Receipts
* Goods Issues
* Stock Adjustments
* Inventory Valuation Inputs

## Does Not Own

* Ledger
* Journal Entries
* Financial Statements

Inventory publishes Business Events to Finance.

---

# 6. HRM

## Owns

* Employees
* Attendance
* Leave
* Shifts
* Recruitment
* Performance
* Training
* Employee Documents
* Organization Structure

## Does Not Own

* Payroll Accounting
* General Ledger

HRM publishes Business Events where accounting is required.

---

# 7. Payroll

## Owns

* Salary Structures
* Payroll Runs
* Earnings
* Deductions
* Payslips
* Payroll Compliance

## Does Not Own

* Employee Master
* Ledger

Payroll publishes accounting events to Finance.

---

# 8. Membership

## Owns

* Members
* Membership Categories
* Renewals
* Member Documents
* Member Communications
* Member Lifecycle

## Does Not Own

* Accounting
* CRM Companies

Membership publishes accounting events to Finance where required.

---

# 9. CRM

## Owns

* Organizations
* Companies
* Contacts
* Opportunities
* Customer Relationships
* Activities
* Interactions

## Does Not Own

* Members
* Employees
* Accounting

CRM provides reference data to other modules.

---

# 10. Projects

## Owns

* Projects
* Milestones
* Tasks
* Project Budgets
* Project Resources

Projects may publish financial events.

---

# 11. Procurement

## Owns

* Purchase Requests
* RFQs
* Purchase Orders
* Vendor Quotations
* Goods Receipt References

Procurement does not create accounting entries.

Finance performs accounting.

---

# 12. Manufacturing

## Owns

* Bills of Material
* Production Orders
* Work Centres
* Routing
* Production Planning

Manufacturing publishes inventory and accounting events.

---

# 13. Fixed Assets

## Owns

* Asset Register
* Asset Lifecycle
* Depreciation Schedule
* Asset Disposal

Financial postings are performed by Finance.

---

# 14. Cross-Module Communication

Modules shall communicate using one of the following mechanisms:

1. Public API
2. Business Event
3. Shared Platform Service

Direct database access across modules is prohibited.

---

# 15. Business Event Ownership

Business Events are immutable.

The publishing module owns the event.

Subscribers shall not modify published events.

Finance consumes accounting-related events.

---

# 16. Shared Services

The following services are shared across all modules:

* Authentication
* Authorization
* Notifications
* Approvals
* Audit
* Files
* Search
* Reporting Framework

Shared services shall not contain module-specific business logic.

---

# 17. Dependency Rules

Application modules shall depend only on:

* Platform Services
* Approved Public APIs
* Business Events

Direct module-to-module database dependencies are prohibited.

---

# 18. Architecture Compliance

Any proposed change to module ownership requires:

1. Architecture Review
2. Impact Assessment
3. ADR
4. Specification Update
5. Implementation Approval

---

# 19. Summary

AllianceOS follows a **Domain Ownership Architecture**.

Each module owns its business domain.

Integration occurs through APIs and Business Events.

Finance is the accounting authority.

Platform provides shared infrastructure.

This boundary model shall remain stable throughout the lifecycle of AllianceOS.

---

**End of Document**
