-- =====================================================
-- USER SESSIONS
-- =====================================================

CREATE TABLE IF NOT EXISTS user_sessions (
    id TEXT PRIMARY KEY,

    user_id TEXT NOT NULL,
    association_id TEXT,

    jwt_id TEXT,

    ip_address TEXT,
    user_agent TEXT,

    login_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    last_activity_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,

    expires_at DATETIME,

    is_active INTEGER NOT NULL DEFAULT 1,

    logged_out_at DATETIME,

    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_user_sessions_user
ON user_sessions(user_id);

CREATE INDEX IF NOT EXISTS idx_user_sessions_association
ON user_sessions(association_id);

CREATE INDEX IF NOT EXISTS idx_user_sessions_active
ON user_sessions(is_active);

CREATE INDEX IF NOT EXISTS idx_user_sessions_last_activity
ON user_sessions(last_activity_at);

CREATE INDEX IF NOT EXISTS idx_user_sessions_login
ON user_sessions(login_at);

-- =====================================================
-- OPTIONAL AUDIT REFERENCE
-- =====================================================

CREATE INDEX IF NOT EXISTS idx_user_sessions_jwt
ON user_sessions(jwt_id);