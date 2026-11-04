export type MercantecJwtPayload = {
  sub: string;
  email?: string;
  name?: string;
  role?: string | string[];
  iss?: string;
  aud?: string | string[];
};
