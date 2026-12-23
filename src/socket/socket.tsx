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

    return <Component {...props} socket={socket.current} />;
  }
  return NewComponent;
};

export default WithSocket;
