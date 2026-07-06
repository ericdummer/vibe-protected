import "next-auth";
import "next-auth/jwt";

declare module "next-auth" {
  interface Session {
    accessToken?: string;
    local_dev?: boolean;
    user: {
      persona?: string;
    } & DefaultSession["user"];
  }

  interface User {
    persona?: string | null;
    accessToken?: string;
    refreshToken?: string;
    local_dev?: boolean;
    expiresIn?: number;
    tokenIssuedAt?: number;
  }
}

declare module "next-auth/jwt" {
  interface JWT {
    persona?: string;
    accessToken?: string;
    refreshToken?: string;
    local_dev?: boolean;
    expiresIn?: number;
    tokenIssuedAt?: number;
  }
}
