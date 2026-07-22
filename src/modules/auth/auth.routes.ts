import { Hono } from "hono";
import { sign, verifyToken } from "../../shared/auth/token";
import {
  passwordPolicyMessage,
  validatePasswordPolicy,
} from "../../shared/security/passwordPolicy";

type Bindings = {
  DB: D1Database;
  JWT_SECRET: string;
};

const authRoutes = new Hono<{ Bindings: Bindings }>();

function bytesToHex(bytes: Uint8Array): string {
  return Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

function getClientIp(c: any): string | null {
  return (
    c.req.header("cf-connecting-ip") ||
    c.req.header("x-forwarded-for") ||
    null
  );
}

function getUserAgent(c: any): string | null {
  return c.req.header("user-agent") || null;
}

async function hashPassword(password: string): Promise<string> {
  const encoder = new TextEncoder();
  const salt = crypto.randomUUID();

  const key = await crypto.subtle.importKey(
    "raw",
    encoder.encode(password),
    "PBKDF2",
    false,
    ["deriveBits"]
  );

  const bits = await crypto.subtle.deriveBits(
    {
      name: "PBKDF2",
      salt: encoder.encode(salt),
      iterations: 100000,
      hash: "SHA-256",
    },
    key,
    256
  );

  const hash = bytesToHex(new Uint8Array(bits));

  return `pbkdf2_sha256$100000$${salt}$${hash}`;
}

async function verifyPassword(
  password: string,
  storedHash: string
): Promise<boolean> {
  if (!password || !storedHash) return false;

  const parts = storedHash.split("$");

  if (parts.length === 4 && parts[0] === "pbkdf2_sha256") {
    const iterations = Number(parts[1]);
    const salt = parts[2];
    const expectedHex = parts[3];

    const keyMaterial = await crypto.subtle.importKey(
      "raw",
      new TextEncoder().encode(password),
      "PBKDF2",
      false,
      ["deriveBits"]
    );

    const derivedBits = await crypto.subtle.deriveBits(
      {
        name: "PBKDF2",
        hash: "SHA-256",
        salt: new TextEncoder().encode(salt),
        iterations,
      },
      keyMaterial,
      256
    );

    return bytesToHex(new Uint8Array(derivedBits)) === expectedHex;
  }

  return storedHash === password;
}

authRoutes.post("/login", async (c) => {
  try {
    const body = await c.req.json();

    const email = String(body?.email || "").trim().toLowerCase();
    const password = String(body?.password || "");

    if (!email || !password) {
      return c.json(
        {
          success: false,
          error: { message: "Email and password required" },
        },
        400
      );
    }

    const user = await c.env.DB
      .prepare(
        `
        SELECT
          u.id,
          u.association_id,
          u.name,
          u.email,
          u.password_hash,
          u.user_type,
          u.status,
          u.force_password_change,
          u.failed_login_attempts,
          u.locked_until,
          u.last_login_at,
          a.name AS association_name,
          a.slug AS association_slug,
          a.logo_url AS association_logo_url
        FROM users u
        LEFT JOIN associations a
          ON a.id = u.association_id
        WHERE lower(u.email) = ?
        LIMIT 1
        `
      )
      .bind(email)
      .first<any>();

    if (!user) {
      return c.json(
        {
          success: false,
          error: { message: "Invalid credentials" },
        },
        401
      );
    }

    if (user.locked_until) {
      const lockedUntil = new Date(user.locked_until);

      if (!Number.isNaN(lockedUntil.getTime()) && lockedUntil > new Date()) {
        return c.json(
          {
            success: false,
            error: {
              message:
                "Account is temporarily locked. Please try again later.",
            },
          },
          423
        );
      }
    }

    if (String(user.status || "").toUpperCase() !== "ACTIVE") {
      return c.json(
        {
          success: false,
          error: { message: "This user account is not active." },
        },
        403
      );
    }

    const passwordOk = await verifyPassword(password, user.password_hash);

    if (!passwordOk) {
      const attempts = Number(user.failed_login_attempts || 0) + 1;
      const shouldLock = attempts >= 5;

      await c.env.DB
        .prepare(
          `
          UPDATE users
          SET
            failed_login_attempts = ?,
            locked_until = ?,
            updated_at = CURRENT_TIMESTAMP
          WHERE id = ?
          `
        )
        .bind(
          attempts,
          shouldLock
            ? new Date(Date.now() + 15 * 60 * 1000).toISOString()
            : null,
          user.id
        )
        .run();

      return c.json(
        {
          success: false,
          error: {
            message: shouldLock
              ? "Too many failed attempts. Account locked for 15 minutes."
              : "Invalid credentials",
          },
        },
        shouldLock ? 423 : 401
      );
    }

    await c.env.DB
      .prepare(
        `
        UPDATE users
        SET
          failed_login_attempts = 0,
          locked_until = NULL,
          last_login_at = CURRENT_TIMESTAMP,
          updated_at = CURRENT_TIMESTAMP
        WHERE id = ?
        `
      )
      .bind(user.id)
      .run();

    const sessionId = crypto.randomUUID();

    await c.env.DB
      .prepare(
        `
        INSERT INTO user_sessions (
          id,
          user_id,
          association_id,
          jwt_id,
          ip_address,
          user_agent,
          login_at,
          last_activity_at,
          expires_at,
          is_active,
          created_at
        )
        VALUES (?, ?, ?, ?, ?, ?, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP, ?, 1, CURRENT_TIMESTAMP)
        `
      )
      .bind(
        sessionId,
        user.id,
        user.association_id || null,
        sessionId,
        getClientIp(c),
        getUserAgent(c),
        new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString()
      )
      .run();

    const token = await sign(
      {
        sub: user.id,
        email: user.email,
        userType: user.user_type || "CHAMBER_ADMIN",
        associationId: user.association_id || null,
        sessionId,
        forcePasswordChange:
          Number(user.force_password_change || 0) === 1,
      },
      c.env.JWT_SECRET
    );

    return c.json({
      success: true,
      data: {
        token,
        sessionId,
        user: {
          id: user.id,
          name: user.name,
          email: user.email,
          userType: user.user_type,
          associationId: user.association_id,
          associationName: user.association_name,
          associationSlug: user.association_slug,
          associationLogoUrl: user.association_logo_url,
          forcePasswordChange:
            Number(user.force_password_change || 0) === 1,
        },
      },
    });
  } catch (err) {
    console.error("Login error:", err);

    return c.json(
      {
        success: false,
        error: { message: "Invalid request format" },
      },
      400
    );
  }
});

authRoutes.post("/change-password", async (c) => {
  try {
    const authHeader = c.req.header("Authorization");

    if (!authHeader?.startsWith("Bearer ")) {
      return c.json(
        {
          success: false,
          error: { message: "No token provided" },
        },
        401
      );
    }

    const payload: any = await verifyToken(
      authHeader.replace("Bearer ", ""),
      c.env.JWT_SECRET
    );

    const userId = payload.sub || payload.id;

    if (!userId) {
      return c.json(
        {
          success: false,
          error: { message: "Invalid token" },
        },
        401
      );
    }

    const body = await c.req.json<any>();

    const currentPassword = String(body.currentPassword || "");
    const newPassword = String(body.newPassword || "");

    if (!currentPassword || !newPassword) {
      return c.json(
        {
          success: false,
          error: {
            message: "Current password and new password are required",
          },
        },
        400
      );
    }

    const policy = validatePasswordPolicy(newPassword);

    if (!policy.valid) {
      return c.json(
        {
          success: false,
          error: {
            message: passwordPolicyMessage(policy.errors),
            errors: policy.errors,
          },
        },
        400
      );
    }

    const user = await c.env.DB
      .prepare(
        `
        SELECT id, password_hash
        FROM users
        WHERE id = ?
        LIMIT 1
        `
      )
      .bind(userId)
      .first<any>();

    if (!user) {
      return c.json(
        {
          success: false,
          error: { message: "User not found" },
        },
        404
      );
    }

    const currentOk = await verifyPassword(
      currentPassword,
      user.password_hash
    );

    if (!currentOk) {
      return c.json(
        {
          success: false,
          error: { message: "Current password is incorrect" },
        },
        400
      );
    }

    const passwordHash = await hashPassword(newPassword);

    await c.env.DB
      .prepare(
        `
        UPDATE users
        SET
          password_hash = ?,
          force_password_change = 0,
          failed_login_attempts = 0,
          locked_until = NULL,
          password_updated_at = CURRENT_TIMESTAMP,
          updated_at = CURRENT_TIMESTAMP
        WHERE id = ?
        `
      )
      .bind(passwordHash, userId)
      .run();

    return c.json({
      success: true,
      message: "Password changed successfully.",
    });
  } catch (err) {
    console.error("Change password error:", err);

    return c.json(
      {
        success: false,
        error: { message: "Unable to change password" },
      },
      400
    );
  }
});

authRoutes.get("/me", async (c) => {
  const authHeader = c.req.header("Authorization");

  if (!authHeader?.startsWith("Bearer ")) {
    return c.json(
      {
        success: false,
        error: { message: "No token provided" },
      },
      401
    );
  }

  try {
    const payload = await verifyToken(
      authHeader.replace("Bearer ", ""),
      c.env.JWT_SECRET
    );

    return c.json({
      success: true,
      data: payload,
    });
  } catch {
    return c.json(
      {
        success: false,
        error: { message: "Invalid token" },
      },
      401
    );
  }
});

export default authRoutes;