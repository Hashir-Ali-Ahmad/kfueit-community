import { NextAuthOptions } from "next-auth";
import GoogleProvider from "next-auth/providers/google";
import { connectDB } from "./db";
import User from "@/models/User";


export const authOptions: NextAuthOptions = {
  providers: [
    GoogleProvider({
      clientId: process.env.GOOGLE_CLIENT_ID!,
      clientSecret: process.env.GOOGLE_CLIENT_SECRET!,
    }),
  ],

  session: {
    strategy: "jwt",
    maxAge: 7 * 24 * 60 * 60, // 7 days
  },

  callbacks: {
    async signIn({ user, account }) {
      if (account?.provider !== "google") return false;

      await connectDB();

      const email = user.email!;
      const domain = email.split("@")[1];

      const existingUser = await User.findOne({ email });

      // 🔹 If user already exists
      if (existingUser) {
        // 🔹 Check if user is blocked
        if (existingUser.status === "BLOCKED") {
          throw new Error("Your account is blocked kindly contact Admin");
        }
        
        // Domain check for non-super-admins
        // if (
        //   existingUser.role !== "SUPER_ADMIN" &&
        //   domain !== "kfueit.edu.pk"
        // ) {
        //   return false;
        // }

        return true;
      }

      // 🔹 New user → must be university email and local part must start with 'cosc'
      // const localPart = email.split("@")[0] || "";
      // if (domain !== "kfueit.edu.pk" || !localPart.toLowerCase().startsWith("cosc")) {
      //   throw new Error("Only cosc*********@kfueit.edu.pk accounts are allowed");
      // }

      // 🔹 New user → must be university email only
      if (domain !== "kfueit.edu.pk") {
        throw new Error("Only @kfueit.edu.pk accounts are allowed");
      }

      // 🔹 Create new regular user
      await User.create({
        name: user.name,
        email,
        role: "USER",
      });

      // 🔹 Emit new user event (for Admin Dashboard)
      const io = (global as any).io;
      if (io) {
        io.emit("new-user");
      }

      return true;
    },

    async jwt({ token, trigger, session }) {
      if (!token.email) return token;

      // Optimistic update from client-side trigger
      if (trigger === "update" && session) {
         return { ...token, ...session };
      }

      await connectDB();

      const dbUser = await User.findOne({ email: token.email });

      // 🔹 If user doesn't exist in DB (was deleted), invalidate the token
      if (!dbUser) {
        return {};
      }

      // 🔹 Check if user is blocked
      if (dbUser.status === "BLOCKED") {
        return {};
      }

      token.id = dbUser._id.toString();
      token.role = dbUser.role;
      token.badges = dbUser.badges || [];

      return token;
    },

    async session({ session, token }) {
      // 🔹 If token is invalid (user was deleted/blocked), return null session
      if (!token.id) {
        return null as any;
      }

      if (session.user) {
        session.user.id = token.id as string;
        session.user.role = token.role as
          | "OWNER"
          | "SUPER_ADMIN"
          | "ADMIN"
          | "MODERATOR"
          | "USER";
        session.user.badges = token.badges as string[];
      }

      return session;
    },
  },

  pages: {
    signIn: "/login",
    error: "/login",
  },

  secret: process.env.NEXTAUTH_SECRET,
};
