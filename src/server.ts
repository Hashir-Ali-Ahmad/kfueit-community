import { createServer } from "http";
import { parse } from "url";
import next from "next";
import { Server } from "socket.io";

const dev = process.env.NODE_ENV !== "production";
const hostname = "localhost";
const port = 3000;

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

    // Join harassment case chat room
    socket.on("join-harassment-chat", (postId: string) => {
      if (postId) {
        socket.join(`harassment_chat_${postId}`);
        console.log(
          `Socket ${socket.id} joined harassment chat room ${postId}`,
        );
      }
    });

    // Leave harassment case chat room
    socket.on("leave-harassment-chat", (postId: string) => {
      if (postId) {
        socket.leave(`harassment_chat_${postId}`);
        console.log(`Socket ${socket.id} left harassment chat room ${postId}`);
      }
    });

    // Typing indicator for harassment chat
    socket.on(
      "typing-harassment",
      (data: { postId: string; userId: string; userName: string }) => {
        if (data.postId) {
          socket.to(`harassment_chat_${data.postId}`).emit("user-typing", {
            userId: data.userId,
            userName: data.userName,
          });
        }
      },
    );

    socket.on("disconnect", () => {
      // console.log("Client disconnected", socket.id);
    });
  });

  httpServer.listen(port, () => {
    console.log(`> Ready on http://${hostname}:${port}`);
  });
});
