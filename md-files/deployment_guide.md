# Deployment Guide: KFUEIT Community App

This guide outlines the steps to take your Next.js application (with custom Socket.IO server) from local development to a live production environment.

## 1. Database: MongoDB Atlas (Cloud)
Your local MongoDB will not be accessible from the internet. You must migrate to a cloud database.

1.  **Sign Up**: Create an account at [MongoDB Atlas](https://www.mongodb.com/).
2.  **Create Cluster**: Deploy a free "Shared" cluster.
3.  **Database User**: Create a user with a username and password (save these).
4.  **Network Access**: Add IP `0.0.0.0/0` (required for most cloud hosts).
5.  **Connection String**: Copy the URI (e.g., `mongodb+srv://<user>:<password>@cluster.mongodb.net/myDatabase`).

## 2. Hosting: Railway or Render
Because this project uses a **custom server** (`src/server.ts`) for Socket.IO, standard static hosting (like Vercel) is difficult. Use a provider that supports persistent Node.js processes.

### Recommended: [Railway.app](https://railway.app/)
1.  Connect your GitHub repository.
2.  The build system will detect `package.json` and run the `build` and `start` scripts.
3.  **Crucial**: Set the environment variable `HOSTNAME=0.0.0.0` so the service is reachable.

## 3. Environment Variables
Add these to your hosting provider's dashboard (Settings > Variables):

| Variable | Value |
| :--- | :--- |
| `MONGO_URI` | Your MongoDB Atlas connection string |
| `NEXTAUTH_SECRET` | A random 32+ character string |
| `NEXTAUTH_URL` | Your production URL (e.g., `https://your-app.up.railway.app`) |
| `GOOGLE_CLIENT_ID` | Your Google OAuth Client ID |
| `GOOGLE_CLIENT_SECRET` | Your Google OAuth Client Secret |
| `HOSTNAME` | `0.0.0.0` |
| `PORT` | `3000` (Railway usually provides this automatically) |

## 4. Google OAuth Configuration
1.  Go to [Google Cloud Console](https://console.cloud.google.com/).
2.  Update **Authorized JavaScript origins**:
    - `https://your-app.up.railway.app`
3.  Update **Authorized redirect URIs**:
    - `https://your-app.up.railway.app/api/auth/callback/google`

## 5. Deployment Checklist
- [ ] Run `npm run lint` locally to ensure no errors.
- [ ] Ensure `dist/server.js` is the target for the `start` script.
- [ ] Verify `GOOGLE_CLIENT_ID` matches the one updated with the production URL.
- [ ] Ensure your `MONGO_URI` does not contain `<password>` placeholders.

---
*Generated on January 1, 2026*

Also Update Server.ts

import { createServer } from "http";
import { parse } from "url";
import next from "next";
import { Server } from "socket.io";

const dev = process.env.NODE_ENV !== "production";
const hostname = process.env.HOSTNAME || "localhost";
const port = parseInt(process.env.PORT || "3000", 10);

// Initialize Next.js
const app = next({ dev, hostname, port });
const handle = app.getRequestHandler();

app.prepare().then(() => {
  const httpServer = createServer(async (req, res) => {
    try {
      const parsedUrl = parse(req.url!, true);
      await handle(req, res, parsedUrl);
    } catch (err) {
      console.error("Error occurred handling", req.url, err);
      res.statusCode = 500;
      res.end("internal server error");
    }
  });

  // Initialize Socket.io
  const io = new Server(httpServer, {
    path: "/api/socket/io", // Custom path to avoid conflicts
    addTrailingSlash: false,
  });

  // Make io accessible globally for API routes
  (global as any).io = io;

  io.on("connection", (socket) => {
    // Join user-specific room
    socket.on("join-user-room", (userId) => {
      if (userId) {
        socket.join(`user_${userId}`);
        console.log(`Socket ${socket.id} joined room user_${userId}`);
      }
    });

    // Join admin dashboard room
    socket.on("join-admin-room", (callback: any) => {
      socket.join("admin_dashboard");
      console.log(`Socket ${socket.id} joined room admin_dashboard`);
      if (typeof callback === "function") callback(true);
    });

    socket.on("disconnect", () => {
      // console.log("Client disconnected", socket.id);
    });
  });

  httpServer.listen(port, "0.0.0.0", () => {
    console.log(`> Ready on http://${hostname}:${port}`);
  });
});
