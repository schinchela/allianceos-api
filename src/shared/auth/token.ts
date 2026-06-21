import { SignJWT, jwtVerify } from "jose";

const encoder = new TextEncoder();

/**
 * CREATE JWT
 */
export async function sign(payload: any, secret: string) {
  return await new SignJWT(payload)
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("7d")
    .sign(encoder.encode(secret));
}

/**
 * VERIFY JWT
 */
export async function verifyToken(token: string, secret: string) {
  const { payload } = await jwtVerify(
    token,
    encoder.encode(secret)
  );

  return payload;
}