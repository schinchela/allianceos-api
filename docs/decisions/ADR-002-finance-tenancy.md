# ADR-002: Finance Tenancy

**Status:** Accepted
**Date:** 2026-06-25
**Owner:** AllianceOS Architecture Team
**Related Module:** Finance
**Related Documents:**

* docs/architecture/03-module-boundaries.md
* docs/architecture/04-business-event-architecture.md

---

# 1. Decision

Finance shall use its own tenancy boundary called:

```text
finance_tenant_id
```

Finance tables shall not use `association_id` as the primary tenancy key.

Associations may enable Finance through the Platform, but Finance shall remain independently tenant-aware.

---

# 2. Context

AllianceOS supports multiple deployment and licensing models.

Finance may be:

1. Enabled for an Association through the Platform.
2. Sold as a standalone Finance product.
3. Integrated with other AllianceOS modules.
4. Used independently without Membership or Association features.

Therefore, Finance cannot assume that every Finance customer is an Association.

---

# 3. Tenancy Model

Finance shall maintain a tenant registry:

```text
finance_tenants
```

Each Finance tenant represents one accounting boundary.

A Finance tenant may be linked to an Association.

A Finance tenant may also exist independently.

---

# 4. Association-Linked Finance

When an Association enables Finance:

```text
tenant_type = ASSOCIATION
source_association_id = <association id>
```

The Finance tenant may use either:

```text
finance_tenant_id = association_id
```

or a generated Finance tenant ID mapped to the Association.

The mapping shall be maintained in `finance_tenants`.

---

# 5. Standalone Finance

When Finance is used independently:

```text
tenant_type = STANDALONE
source_association_id = NULL
```

The Finance tenant ID shall be generated independently.

---

# 6. Rule

All Finance-owned tables shall be scoped by:

```text
finance_tenant_id
```

Only `finance_tenants` may store:

```text
source_association_id
```

No other Finance table shall use `association_id` as the tenancy boundary.

---

# 7. Rationale

This decision allows Finance to operate as:

* A standalone enterprise product.
* A Platform-enabled Association application.
* A shared accounting engine for other AllianceOS modules.

It prevents Finance from becoming tightly coupled to the Association domain.

---

# 8. Consequences

## Positive

* Finance can be sold independently.
* Finance can support non-association customers.
* Finance remains architecturally clean.
* Platform associations can still use Finance.
* Future enterprise tenants are supported.

## Negative

* A tenant mapping layer is required.
* Platform provisioning must create or link Finance tenants.
* Developers must not assume `association_id` inside Finance.

---

# 9. Implementation Rules

Finance repositories shall always filter by `finance_tenant_id`.

Finance APIs shall resolve the current Finance tenant before accessing Finance data.

The resolved Finance tenant may come from:

* Association context
* Platform subscription
* Standalone Finance tenant context
* Explicit finance tenant selection

---

# 10. Compliance

Any Finance table using `association_id` directly as its tenancy key violates this ADR.

Any future change to Finance tenancy requires a new ADR.

---

# 11. Status

Accepted.

This ADR is effective immediately.

---

End of Document
