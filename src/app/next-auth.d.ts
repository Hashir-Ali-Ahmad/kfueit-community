import { DefaultSession } from "next-auth"
import NextAuth from "next-auth";

// declare module "next-auth"{
//     interface Session{
//         user:{
//             id:string
//         } & DefaultSession['user']
//     }
// }


declare module "next-auth" {
    interface Session {
        user: {
            id?: string;
            role?: "OWNER" | "SUPER_ADMIN" | "ADMIN" | "MODERATOR" | "USER";
            badges?: string[];
            email?: string | null;
            name?: string | null;
        };
    }
}

declare module "next-auth/jwt" {
    interface JWT {
        id?: string;
        role?: "OWNER" | "SUPER_ADMIN" | "ADMIN" | "MODERATOR" | "USER";
        badges?: string[];
    }
}

export{}