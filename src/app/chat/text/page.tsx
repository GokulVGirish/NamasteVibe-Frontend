"use client";
import WithSocket from "@/socket/socket";
import { useCallback, useEffect, useRef, useState } from "react";
import { FaPaperPlane } from "react-icons/fa";
import { Socket } from "socket.io-client";
import Spinner from "@/components/spinner";
import { Toaster } from "sonner";
import { useChat } from "@/socket/useChat";
import ReportPartner from "@/components/ReportPartner";

interface Props {
  socket: Socket | null;
}
const TextChat = ({ socket }: Props) => {
  const userId = useRef<string | null>(null);
  const receiverId = useRef<string | null>(null);
  const chat = useChat(socket, receiverId);
  const [isLoading, setIsLoading] = useState(true);
  const [newMessage, setNewMessage] = useState("");
  const [messages, setMessages] = useState<
    { role: "me" | "received"; message: string }[]
  >([]);
  const [isTyping, setIsTyping] = useState(false);
  const timeout=useRef<NodeJS.Timeout | null>(null);
  
  const startSearch =useCallback( () => {
    if (receiverId.current) receiverId.current = null;
    socket?.emit("find_match", { mode: "text" });
  },[socket])
  const { next } = chat;
  const handleNext = useCallback((block = false) => {
    if (timeout.current) clearTimeout(timeout.current);
    setIsTyping(false);
    setMessages([]);
    setNewMessage("");
    next("text", block);
    setIsLoading(true);
    if (receiverId.current) receiverId.current = null;
  }, [next]);
  useEffect(() => {


    socket?.on("user_id", (myId) => {
      userId.current = myId;
        startSearch();
    });
  

    socket?.on("match_found", ({ userId }) => {
      setIsLoading(false);
      receiverId.current = userId;
    });

    socket?.on("message", (message) => {
      setMessages((prevState) => [
        ...prevState,
        { role: "received", message: message },
      ]);
    });

    const handlePartnerTyping = () => {
      setIsTyping(true);
      if (timeout.current) clearTimeout(timeout.current);

      timeout.current = setTimeout(() => setIsTyping(false), 1000);
    };
    socket?.on("typing", handlePartnerTyping);

    socket?.on("handle-next", () => {
      receiverId.current = null;
      handleNext();
    });
    return () => {
      socket?.off("user_id");
      socket?.off("match_found");
      socket?.off("message");
      socket?.off("typing", handlePartnerTyping);
      socket?.off("handle-next");
      socket?.emit("assist-partner", receiverId.current);
      if (timeout.current) clearTimeout(timeout.current);
    };
  }, [socket,startSearch,handleNext]);

  const sendMessage = () => {
    chat.send(newMessage, () => {
      setMessages((prev) => [...prev, { role: "me", message: newMessage }]);
      setNewMessage((draft) => draft === newMessage ? "" : draft);
    });
  };

  const handleTyping = (e: React.ChangeEvent<HTMLInputElement>) => {
    setNewMessage(e.target.value);
    chat.typing();
  };

  return (
    <div className="flex flex-col pt-32 md:pt-40 min-h-screen p-4 bg-gradient-to-b from-gray-900 to-black">
      <Toaster duration={1500} position="top-right"/>
      <div className="w-full max-w-2xl mx-auto bg-gray-800 rounded-lg shadow-lg overflow-hidden flex flex-col h-[70vh] md:h-[80vh]">
        <div className="flex-1 overflow-y-auto p-4 bg-gray-700 rounded-lg shadow-inner flex flex-col gap-3 relative">
          {!isLoading && (
            <div className="sticky top-0 z-10 flex flex-wrap justify-end gap-2">
            <ReportPartner socket={socket} partner={receiverId.current} />
            <button onClick={() => handleNext(true)}
              className="rounded-lg bg-red-800 px-3 py-2 text-sm text-white hover:bg-red-700">
              Block guest
            </button>
            </div>
          )}
          {isLoading ? (
            <div className="absolute inset-0 flex items-center justify-center bg-gray-700 bg-opacity-80 z-10">
              <Spinner />
            </div>
          ) : (
            <div className="flex flex-col gap-2">
              {messages.map((message, index) => {
                if (message.role === "received") {
                  return (
                    <div
                      key={index}
                      className="bg-black text-white p-3 rounded-lg max-w-xs self-start transition-transform transform hover:scale-105"
                    >
                      {message.message}
                    </div>
                  );
                } else {
                  return (
                    <div
                      key={index}
                      className="bg-gray-600 p-3 rounded-lg text-gray-300 max-w-xs self-end transition-transform transform hover:scale-105"
                    >
                      {message.message}
                    </div>
                  );
                }
              })}
              {isTyping && (
                <div className="text-gray-400 text-sm italic">
                  User is typing...
                </div>
              )}
            </div>
          )}
        </div>

        <form
          className="flex p-3 border-t border-gray-600 gap-2 bg-gray-800"
          onSubmit={(event) => {
            event.preventDefault();
            if (!isLoading && newMessage.trim()) sendMessage();
          }}
        >
          <input
            disabled={isLoading}
            aria-label="Message"
            enterKeyHint="send"
            type="text"
            value={newMessage}
            maxLength={2000}
            onChange={handleTyping}
            placeholder="Type your message..."
            className="min-w-0 flex-1 border border-gray-600 rounded-lg p-3 bg-gray-700 text-white focus:outline-none focus:ring-2 focus:ring-blue-500 transition duration-200"
          />
          <button
            type="submit"
            aria-label="Send message"
            disabled={isLoading || !newMessage.trim()}
            className="bg-black text-white rounded-lg px-4 py-2 hover:bg-gray-800 transition duration-200 flex items-center justify-center"
          >
            <FaPaperPlane />
          </button>
          {!isLoading && (
            <button
              type="button"
              className=" bg-black hover:bg-gray-800 font-bold text-white rounded-lg px-6 py-3 shadow-md  hover:shadow-lg transition-all duration-300 transform hover:scale-105 active:scale-95 flex items-center justify-center"
              onClick={() => handleNext()}
            >
              Next
            </button>
          )}
        </form>
      </div>
    </div>
  );
};
export default WithSocket(TextChat);
