import { useEffect, useRef } from "react";
import type { Socket } from "socket.io-client";
import { toast } from "sonner";

export function useChat(socket: Socket | null, receiver: { current: string | null }) {
  const pending = useRef<string | null>(null);
  const typingAt = useRef(0);

  useEffect(() => {
    const delayed = (ms: number) => {
      toast.info(`Searching again in ${Math.ceil(ms / 1000)}s`, { duration: ms });
    };
    socket?.on("search-delay", delayed);
    return () => {
      socket?.off("search-delay", delayed);
      pending.current = null;
    };
  }, [socket]);

  function typing() {
    const time = performance.now();
    if (!receiver.current || !socket?.connected || time < typingAt.current) return;
    typingAt.current = time + 500;
    socket.volatile.emit("typing", receiver.current);
  }

  function send(message: string, accepted: () => void) {
    const to = receiver.current;
    if (!message.trim()) return toast.error("Enter a message");
    if (!socket?.connected || !to) return toast.error("Wait for a match");
    if (pending.current === to) return;
    pending.current = to;
    socket.timeout(5000).emit("message", { message, to }, (err: Error | null, status: string) => {
      if (pending.current !== to) return;
      pending.current = null;
      if (receiver.current !== to) return;
      if (err) return toast.error("Couldn’t confirm whether your message was sent");
      if (status === "limited") return toast.error("Message limit reached. Try again in a few seconds.");
      if (status !== "accepted") return toast.error("Message not sent");
      accepted();
    });
  }

  return { send, typing };
}
