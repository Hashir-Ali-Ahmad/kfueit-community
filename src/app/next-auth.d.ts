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
            role?: "SUPER_ADMIN" | "ADMIN" | "USER";
        };
    }
}

declare module "next-auth/jwt" {
    interface JWT {
        id?: string;
        role?: "SUPER_ADMIN" | "ADMIN" | "USER";
    }
}

export{}