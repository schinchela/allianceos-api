export interface AuthPayload {
  sub: string;
  email: string;
  userType: string;
  associationId: string | null;
  exp: number;
}