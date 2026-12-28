"use client";
import { useEffect, useRef, useState } from "react";
import { io, Socket } from "socket.io-client";

const WithSocket = <P extends object>(
  Component: React.ComponentType<P & { socket: Socket | null }>
) => {
  function NewComponent(props: P) {
    const socket = useRef<Socket | null>(null);
    const [isSocketReady, setIsSocketReady] = useState(false);
    const [accessError, setAccessError] = useState("");
    const [online, setOnline] = useState<number | null>(null);

    useEffect(() => {
      const socketInstance = io(process.env.NEXT_PUBLIC_SERVER_URL, {
        reconnection: true,
        withCredentials: true,
        secure: true,
      });

      const suspended = () => setAccessError("This guest is temporarily suspended from chat.");
      socketInstance.on("guest-suspended", suspended);
      socketInstance.on("connect_error", (error) => {
        if (error.message === "guest-suspended") suspended();
        if (error.message === "moderation-unavailable") {
          setAccessError("Chat is temporarily unavailable. Refresh to retry.");
        }
      });
      socketInstance.on("connect", () => setAccessError(""));
      socketInstance.on("online-count", setOnline);
      socketInstance.on("disconnect", () => setOnline(null));
      socket.current = socketInstance;
      setIsSocketReady(true); 

      return () => {
        if (socket.current) {
          socket.current.disconnect();
          socket.current = null;
        }
      };
    }, []);

    if (accessError) {
      return <p role="alert" className="pt-40 px-6 text-center">{accessError}</p>;
    }
    if (!isSocketReady) {
      return null; 
    }

    return (
      <>
        {online !== null && (
          <div className="absolute inset-x-0 top-24 flex items-center justify-center gap-2 text-sm text-gray-200 md:top-32">
            <span aria-hidden="true" className="h-2 w-2 rounded-full bg-emerald-400" />
            {online} {online === 1 ? "guest" : "guests"} online · including you
          </div>
        )}
        <Component {...props} socket={socket.current} />
      </>
    );
  }
  return NewComponent;
};

export default WithSocket;
