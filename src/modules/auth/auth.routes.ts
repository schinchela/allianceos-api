import { Hono } from "hono";
import { sign, verifyToken } from "../../shared/auth/token";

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

    const actualHex = bytesToHex(new Uint8Array(derivedBits));

    return actualHex === expectedHex;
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
          error: {
            message: "Email and password required",
          },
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
          error: {
            message: "Invalid credentials",
          },
        },
        401
      );
    }

    if (user.status !== "ACTIVE") {
      return c.json(
        {
          success: false,
          error: {
            message: "User is inactive",
          },
        },
        403
      );
    }

    const passwordOk = await verifyPassword(
      password,
      user.password_hash
    );

    if (!passwordOk) {
      return c.json(
        {
          success: false,
          error: {
            message: "Invalid credentials",
          },
        },
        401
      );
    }

    const token = await sign(
      {
        sub: user.id,
        email: user.email,
        userType: user.user_type || "CHAMBER_ADMIN",
        associationId: user.association_id || null,
      },
      c.env.JWT_SECRET
    );

    return c.json({
      success: true,
      data: {
        token,
        user: {
          id: user.id,
          name: user.name,
          email: user.email,
          userType: user.user_type,
          associationId: user.association_id,

          associationName: user.association_name,
          associationSlug: user.association_slug,
          associationLogoUrl: user.association_logo_url,
        },
      },
    });
  } catch (err) {
    console.error("Login error:", err);

    return c.json(
      {
        success: false,
        error: {
          message: "Invalid request format",
        },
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
        error: {
          message: "No token provided",
        },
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
        error: {
          message: "Invalid token",
        },
      },
      401
    );
  }
});

export default authRoutes;