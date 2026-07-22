CREATE TABLE IF NOT EXISTS contacts (
    id TEXT PRIMARY KEY,

    tenant_id TEXT NOT NULL,

    owner_type TEXT NOT NULL,
    owner_id TEXT NOT NULL,

    contact_code TEXT NOT NULL,

    salutation TEXT,

    first_name TEXT NOT NULL,
    middle_name TEXT,
    last_name TEXT NOT NULL,

    display_name TEXT NOT NULL,

    designation TEXT,

    email TEXT,
    mobile TEXT,
    alternate_mobile TEXT,

    office_phone TEXT,
    extension_number TEXT,

    preferred_language TEXT,
    preferred_contact_method TEXT,

    is_primary INTEGER NOT NULL DEFAULT 0,

    status TEXT NOT NULL DEFAULT 'ACTIVE',

    version INTEGER NOT NULL DEFAULT 1,

    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    created_by TEXT,

    updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_by TEXT,

    CHECK (
        owner_type IN (
            'PARTY',
            'EMPLOYEE',
            'MEMBER',
            'WAREHOUSE',
            'PROJECT',
            'BANK',
            'ASSET',
            'OTHER'
        )
    ),

    CHECK (
        status IN (
            'ACTIVE',
            'INACTIVE',
            'ARCHIVED'
        )
    ),

    CHECK (
        is_primary IN (0,1)
    )
);

CREATE TABLE IF NOT EXISTS contact_roles (
    id TEXT PRIMARY KEY,

    tenant_id TEXT NOT NULL,

    contact_id TEXT NOT NULL,

    role_code TEXT NOT NULL,

    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,

    FOREIGN KEY(contact_id)
        REFERENCES contacts(id)
        ON DELETE CASCADE
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_contact_roles_unique
ON contact_roles (
    tenant_id,
    contact_id,
    role_code
);

CREATE INDEX IF NOT EXISTS idx_contacts_owner
ON contacts (
    tenant_id,
    owner_type,
    owner_id
);

CREATE INDEX IF NOT EXISTS idx_contacts_display_name
ON contacts (
    tenant_id,
    display_name
);

CREATE INDEX IF NOT EXISTS idx_contacts_code
ON contacts (
    tenant_id,
    contact_code
);

CREATE INDEX IF NOT EXISTS idx_contacts_email
ON contacts (
    tenant_id,
    email
);

CREATE INDEX IF NOT EXISTS idx_contacts_mobile
ON contacts (
    tenant_id,
    mobile
);

CREATE INDEX IF NOT EXISTS idx_contacts_status
ON contacts (
    tenant_id,
    status
);

CREATE INDEX IF NOT EXISTS idx_contact_roles_contact
ON contact_roles (
    tenant_id,
    contact_id
);