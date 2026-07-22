-- ============================================================================
-- 0168_core_party_master_hardening.sql
--
-- Hardens the canonical Core Party Master for:
-- - paginated Party Master listing
-- - status and party-kind filtering
-- - deterministic sorting
-- - active-party reference searches
-- - relationship dependency inspection
--
-- This migration intentionally does not recreate the parties table.
-- Migration 0108 already provides:
-- - party identity
-- - lifecycle status
-- - optimistic version number
-- - audit fields
-- - party relationships
-- ============================================================================

-- --------------------------------------------------------------------------
-- Party Master list and reference-search indexes
-- --------------------------------------------------------------------------

CREATE INDEX IF NOT EXISTS idx_parties_tenant_kind
ON parties (
  tenant_id,
  party_kind
);

CREATE INDEX IF NOT EXISTS idx_parties_tenant_kind_status
ON parties (
  tenant_id,
  party_kind,
  status
);

CREATE INDEX IF NOT EXISTS idx_parties_tenant_status_display_name
ON parties (
  tenant_id,
  status,
  display_name
);

CREATE INDEX IF NOT EXISTS idx_parties_tenant_status_party_code
ON parties (
  tenant_id,
  status,
  party_code
);

CREATE INDEX IF NOT EXISTS idx_parties_tenant_display_name_code
ON parties (
  tenant_id,
  display_name,
  party_code
);

CREATE INDEX IF NOT EXISTS idx_parties_tenant_legal_name
ON parties (
  tenant_id,
  legal_name
);

CREATE INDEX IF NOT EXISTS idx_parties_tenant_created_at
ON parties (
  tenant_id,
  created_at
);

CREATE INDEX IF NOT EXISTS idx_parties_tenant_updated_at
ON parties (
  tenant_id,
  updated_at
);

-- --------------------------------------------------------------------------
-- Party relationship dependency and lifecycle indexes
-- --------------------------------------------------------------------------

CREATE INDEX IF NOT EXISTS idx_party_relationships_from_status
ON party_relationships (
  tenant_id,
  from_party_id,
  status
);

CREATE INDEX IF NOT EXISTS idx_party_relationships_to_status
ON party_relationships (
  tenant_id,
  to_party_id,
  status
);

CREATE INDEX IF NOT EXISTS idx_party_relationships_type_status
ON party_relationships (
  tenant_id,
  relationship_type,
  status
);

CREATE INDEX IF NOT EXISTS idx_party_relationships_effective_dates
ON party_relationships (
  tenant_id,
  effective_from,
  effective_to
);