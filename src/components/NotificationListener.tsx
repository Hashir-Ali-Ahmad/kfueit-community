"use client";

import { useEffect } from "react";
import { useSocket } from "@/components/SocketContext";
import { toast } from "sonner";
import { useRouter } from "next/navigation";

export default function NotificationListener() {
  const { socket } = useSocket();
  const router = useRouter();

  useEffect(() => {
    if (!socket) return;

    const handleNotification = (newNotification: any) => {
      // Play sound
      try {
        const sound = new Audio("https://assets.mixkit.co/active_storage/sfx/2869/2869-preview.mp3");
        sound.volume = 0.5;
        sound.play().catch((e) => console.log("Audio play failed", e));
      } catch (e) {
        console.error("Audio error", e);
      }

      // Show toast
      toast(newNotification.title, {
        description: newNotification.message,
        action: newNotification.link ? {
          label: "View",
          onClick: () => router.push(newNotification.link),
        } : undefined,
      });
    };

    socket.on("notification", handleNotification);

    return () => {
      socket.off("notification", handleNotification);
    };
  }, [socket, router]);

  return null; // This component renders nothing
}
