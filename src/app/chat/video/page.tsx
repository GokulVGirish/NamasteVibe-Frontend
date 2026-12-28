"use client";
import { useEffect, useRef, useState } from "react";
import { FaArrowRight, FaPaperPlane } from "react-icons/fa";
import WithSocket from "@/socket/socket";
import { Socket } from "socket.io-client";
import Spinner from "@/components/spinner";
import { Toaster } from "sonner";
import { useChat } from "@/socket/useChat";
import ReportPartner from "@/components/ReportPartner";
function mediaErrorMessage(error: unknown) {
  if (!navigator.mediaDevices?.getUserMedia) {
    return "Open this page over HTTPS in a browser that supports video calls.";
  }
  switch (error instanceof Error ? error.name : "") {
    case "NotAllowedError":
    case "SecurityError":
      return "Allow camera and microphone access in your browser and device settings.";
    case "NotFoundError":
      return "Connect a camera and microphone, then try again.";
    case "NotReadableError":
      return "Close other apps using your camera or microphone, then try again.";
    default:
      return "Couldn’t start your camera or microphone. Check your devices and try again.";
  }
}

interface Props {
  socket: Socket | null;
}
const stun: RTCIceServer = { urls: "stun:bn-turn2.xirsys.com" };

const VideoChat = ({ socket }: Props) => {
  const [messages, setMessages] = useState<
    { role: "me" | "received"; message: string }[]
  >([]);
  const [newMessage, setNewMessage] = useState("");

  const userId = useRef<string | null>(null);
  // const [receiverId, setReceiverId] = useState<string | null>(null);
  const receiverId = useRef<string | null>(null);
  const mediaRequest = useRef(0);
  const iceServers = useRef<RTCIceServer[]>([stun]);
  const pendingIce = useRef<RTCIceCandidateInit[]>([]);
  const pendingOffer = useRef<RTCSessionDescriptionInit | null>(null);
  const resetSignals = () => {
    pendingIce.current = [];
    pendingOffer.current = null;
  };
  const chat = useChat(socket, receiverId);
  const [loading, setLoading] = useState(true);
  const [mediaError, setMediaError] = useState<{
    message: string;
    partner: string;
    isMaster: boolean;
  } | null>(null);
  const [videoStatus, setVideoStatus] = useState<"ready" | "reconnecting" | "lost">("ready");
  useEffect(() => {
    if (videoStatus !== "reconnecting") return;
    const timer = window.setTimeout(() => setVideoStatus("lost"), 15000);
    return () => window.clearTimeout(timer);
  }, [videoStatus]);
  const peerConnection = useRef<RTCPeerConnection | null>(null);
  const localStreamRef = useRef<MediaStream | null>(null);
  const preferences = useRef({ audio: true, video: true });
  const [enabled, setEnabled] = useState(preferences.current);
  const toggleMedia = (kind: "audio" | "video") => {
    const next = { ...preferences.current, [kind]: !preferences.current[kind] };
    preferences.current = next;
    localStreamRef.current?.getTracks().forEach((track) => {
      if (track.kind === kind) track.enabled = next[kind];
    });
    setEnabled(next);
  };
  const localVideoRef = useRef<HTMLVideoElement>(null);
  const remoteVideoRef = useRef<HTMLVideoElement>(null);
  const [isTyping, setIsTyping] = useState(false);
  const typingTimeoutRef = useRef<NodeJS.Timeout | null>(null);



  const setUserId = (myId: string) => {
    userId.current = myId;
    startSearch();
  };
  const handleMatchFound = ({
    userId,
    isMaster,
    relay,
  }: {
    userId: string;
    isMaster: boolean;
    relay?: RTCIceServer;
  }) => {
    iceServers.current = relay ? [stun, relay] : [stun];
    receiverId.current = userId;
    setVideoStatus("ready");
    setLoading(false);
    startRtcConnection(userId, isMaster);
  };
  const handleNextUser = () => {
    receiverId.current = null;
    handleNext();
  };
  const addCandidate = async (peer: RTCPeerConnection, candidate: RTCIceCandidateInit) => {
    try {
      await peer.addIceCandidate(candidate);
    } catch (error) {
      console.warn("Could not apply ICE candidate", error);
    }
  };
  const applyDescription = async (peer: RTCPeerConnection, description: RTCSessionDescriptionInit) => {
    const queue = pendingIce.current;
    await peer.setRemoteDescription(description);
    if (pendingIce.current !== queue || peerConnection.current !== peer) return;
    await Promise.all(queue.splice(0).map((candidate) => addCandidate(peer, candidate)));
  };
  const handleOffer = async (e: {
    offer: RTCSessionDescriptionInit;
    from: string;
  }) => {
    if (e.from !== receiverId.current) return;
    const peer = peerConnection.current;
    if (!peer) {
      pendingOffer.current = e.offer;
      return;
    }
    const request = mediaRequest.current;
    try {
      await applyDescription(peer, e.offer);
      if (request !== mediaRequest.current) return;
      const answer = await peer.createAnswer();
      await peer.setLocalDescription(answer);
      if (request !== mediaRequest.current || receiverId.current !== e.from) return;
      socket?.emit("answer", { from: userId.current, to: e.from, answer });
    } catch (error) {
      console.log("offer listener error", error);
    }
  };
  const handleAnswer = async (e: { answer: RTCSessionDescriptionInit }) => {
    const peer = peerConnection.current;
    if (!peer) return;
    try {
      await applyDescription(peer, e.answer);
    } catch (error) {
      console.log("answer listener error", error);
    }
  };
  const handleCandidate = ({ candidate, from }: { candidate: RTCIceCandidateInit; from: string }) => {
    if (from !== receiverId.current) return;
    const peer = peerConnection.current;
    if (!peer?.remoteDescription) {
      if (pendingIce.current.length < 128) pendingIce.current.push(candidate);
      return;
    }
    void addCandidate(peer, candidate);
  };
  const handleMessages = (message: string) => {
    setMessages((prev) => [...prev, { role: "received", message: message }]);
  };
  const handleTypingEvent = () => {
    setIsTyping(true);
    if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);

    typingTimeoutRef.current = setTimeout(() => setIsTyping(false), 3000);
  };

  const startSearch = () => {
    mediaRequest.current++;
    localStreamRef.current?.getTracks().forEach((track) => track.stop());
    localStreamRef.current = null;
    if (localVideoRef.current) localVideoRef.current.srcObject = null;
    if (remoteVideoRef.current) remoteVideoRef.current.srcObject = null;
    setMediaError(null);
    resetSignals();
    peerConnection.current?.close();
    peerConnection.current = null;
    setVideoStatus("ready");
    setLoading(true);

    receiverId.current = null;
    if (socket?.active) socket.emit("find_match", { mode: "video" });
  };

  useEffect(() => {
    // Start searching for a match on load

    socket?.on("user_id", setUserId);
    socket?.on("match_found", handleMatchFound);
    socket?.on("handle-next", handleNextUser);
    socket?.on("offer", handleOffer);
    socket?.on("answer", handleAnswer);
    socket?.on("candidate", handleCandidate);
    socket?.on("message", handleMessages);
    socket?.on("typing", handleTypingEvent);

    // Clean up socket events on component unmount
    return () => {
      mediaRequest.current++;
      resetSignals();
      peerConnection.current?.close();
      socket?.emit("assist-partner",receiverId.current)
      socket?.off("user_id", setUserId);
      socket?.off("match_found", handleMatchFound);
      socket?.off("handle-next", handleNextUser);
      socket?.off("offer", handleOffer);
      socket?.off("answer", handleAnswer);
      socket?.off("candidate", handleCandidate);
      socket?.off("message", handleMessages);
      socket?.off("typing", handleTypingEvent);
      notifyPartnerExit()
      peerConnection.current?.close();
      peerConnection.current = null;
      if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);


      if (localStreamRef.current) {
        localStreamRef.current.getTracks().forEach((track) => track.stop());
        localStreamRef.current = null;
      }
    };
  }, [socket]);

  const notifyPartnerExit = async () => {
    try {
      await fetch(`${process.env.NEXT_PUBLIC_SERVER_URL}/api/assist-partner`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ id: receiverId.current }),
      });
      console.log("Partner notified successfully");
    } catch (error) {
      console.error("Failed to notify partner:", error);
    }
  };
  

  const handleNext = (block = false) => {
    setMediaError(null);
    resetSignals();
    setVideoStatus("ready");
    mediaRequest.current++;
    if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);
    setIsTyping(false);
    setMessages([]);
    setNewMessage("");

    setLoading(true);

    if (localStreamRef.current) {
      localStreamRef.current.getTracks().forEach((track) => track.stop());
      localStreamRef.current = null;
    }
    if (localVideoRef.current) {
      localVideoRef.current.srcObject = null;
    }
    if (remoteVideoRef.current) {
      remoteVideoRef.current.srcObject = null;
    }
    if (peerConnection.current) {
      peerConnection.current.close();
      peerConnection.current = null;
    }
    chat.next("video", block);
    receiverId.current = null;
  };

  const sendMessage = () => {
    chat.send(newMessage, () => {
      setMessages((prev) => [...prev, { role: "me", message: newMessage }]);
      setNewMessage((draft) => draft === newMessage ? "" : draft);
    });
  };

  const startRtcConnection = async (toId: string, isMaster: boolean) => {
    setMediaError(null);
    const request = ++mediaRequest.current;
    let stream: MediaStream;
    try {
      stream = await navigator.mediaDevices.getUserMedia({
        video: {
          width: { ideal: 1280 },
          height: { ideal: 720 },
          frameRate: { ideal: 30, max: 60 },
        },
        audio: true,
      });
    } catch (error) {
      if (request === mediaRequest.current && receiverId.current === toId) {
        setMediaError({ message: mediaErrorMessage(error), partner: toId, isMaster });
      }
      return;
    }
    try {
      // Permission can arrive after Next or after leaving the page.
      if (request !== mediaRequest.current) {
        stream.getTracks().forEach((track) => track.stop());
        return;
      }
      // Use the latest choices even if they changed during the permission prompt.
      stream.getAudioTracks().forEach((track) => { track.enabled = preferences.current.audio; });
      stream.getVideoTracks().forEach((track) => { track.enabled = preferences.current.video; });
      localStreamRef.current = stream;

      if (localVideoRef.current) {
        localVideoRef.current.srcObject = localStreamRef.current;
        localVideoRef.current.muted = true;
      }
      peerConnection.current = new RTCPeerConnection({ iceServers: iceServers.current });

      if (localStreamRef.current && peerConnection.current) {
        localStreamRef.current.getTracks().forEach((track) => {
          peerConnection.current?.addTrack(track, localStreamRef.current!);
        });
        const sender = peerConnection.current
          .getSenders()
          .find((s) => s.track?.kind === "video");
        const params = sender?.getParameters() as RTCRtpSendParameters | undefined;
        if (sender && params?.encodings?.length) {
          params.encodings[0].maxBitrate = 2500000;
          sender
            .setParameters(params)
            .catch((err) => console.error("Failed to set parameters:", err));
        }
      }
      peerConnection.current.ontrack = (e) => {
        if (remoteVideoRef.current) {
          remoteVideoRef.current.srcObject = e.streams[0];
        }
      };
      peerConnection.current.onicecandidate = (e) => {
        if (e.candidate) {
          socket?.emit("candidate", {
            candidate: e.candidate,
            from: userId.current,
            to: toId,
          });
        }
      };
      // Both participants see connection changes. Only the caller restarts ICE.
      const connection = peerConnection.current;
      connection.addEventListener("iceconnectionstatechange", () => {
        if (mediaRequest.current !== request || peerConnection.current !== connection) return;
        const state = connection.iceConnectionState;
        if (state === "disconnected" || state === "failed") {
          setVideoStatus((current) => current === "lost" ? current : "reconnecting");
        } else if (state === "connected" || state === "completed") {
          setVideoStatus("ready");
        }
      });
      if (!isMaster && pendingOffer.current) {
        const offer = pendingOffer.current;
        pendingOffer.current = null;
        await handleOffer({ offer, from: toId });
      }
      if (isMaster) {
        const peer = peerConnection.current;
        const isCurrent = () =>
          peerConnection.current === peer && mediaRequest.current === request &&
          receiverId.current === toId && socket?.connected;
        const sendOffer = async (iceRestart: boolean) => {
          const offer = await peer.createOffer({ iceRestart });
          if (!isCurrent()) return;
          await peer.setLocalDescription(offer);
          if (isCurrent()) socket?.emit("offer", { from: userId.current, to: toId, offer });
        };

        // Only the original caller retries, so both peers cannot offer at once.
        let retried = false;
        peer.oniceconnectionstatechange = () => {
          if (peer.iceConnectionState !== "failed" || retried || !isCurrent()) return;
          if (peer.signalingState !== "stable") return;
          retried = true;
          void sendOffer(true).catch((error) => {
            if (isCurrent()) console.error("ICE restart failed", error);
          });
        };
        await sendOffer(false);
      }
    } catch (error) {
      console.log(error);
    }
  };
  const handleTyping = (e: React.ChangeEvent<HTMLInputElement>) => {
    setNewMessage(e.target.value);
    chat.typing();
  };

  return (
    <div className="flex flex-col md:flex-row pt-32 md:pt-40 min-h-screen p-2 bg-gradient-to-b from-gray-900 to-black">
      <Toaster duration={1500} position="top-right" />
      <div className="relative flex flex-col gap-4 w-full md:w-2/3 p-4">
        {/* First Video Container */}
        <div className="relative bg-gray-600 h-[40vh] sm:h-[50vh] md:h-[60vh] lg:h-[80vh] rounded-lg shadow-lg overflow-hidden">
          {mediaError && (
            <div className="absolute inset-x-4 top-4 z-20 rounded-xl bg-black/90 p-4 text-center text-white">
              <p role="alert">{mediaError.message}</p>
              <button
                className="mt-3 rounded-lg bg-blue-600 px-4 py-2 hover:bg-blue-700"
                onClick={() => {
                  if (receiverId.current === mediaError.partner) {
                    void startRtcConnection(mediaError.partner, mediaError.isMaster);
                  }
                }}
              >
                Try again
              </button>
            </div>
          )}
          {/* Centered Spinner */}
          {loading && (
            <div className="absolute inset-0 flex items-center justify-center z-20">
              <Spinner />
            </div>
          )}

          <video
            className="w-full h-full rounded-lg object-cover"
            autoPlay
            playsInline
            ref={remoteVideoRef}
          ></video>
          {!loading && videoStatus !== "ready" && (
            <div role="status" className="pointer-events-none absolute inset-x-0 top-4 z-20 flex justify-center px-4">
              <span className="rounded-xl bg-black/80 px-4 py-2 text-center text-sm text-white">
                {videoStatus === "reconnecting"
                  ? "Reconnecting video…"
                  : "Video connection lost. Wait or choose Next."}
              </span>
            </div>
          )}

          {/* Next Button */}
          {!loading && (
            <div className="absolute bottom-16 right-4 z-30">
              <ReportPartner socket={socket} partner={receiverId.current} />
            </div>
          )}
          {!loading && (
            <button onClick={() => handleNext(true)}
              className="absolute bottom-4 right-20 z-20 rounded-lg bg-red-800 px-3 py-2 text-sm text-white hover:bg-red-700">
              Block guest
            </button>
          )}
          {!loading && (
            <button
              onClick={() => handleNext()}
              aria-label="Next partner"
              className="absolute bottom-4 right-4 bg-blue-600 text-white rounded-full w-12 h-12 flex items-center justify-center shadow-lg hover:bg-blue-700 transition-transform transform hover:scale-105"
            >
              <FaArrowRight size={18} />
            </button>
          )}
            <div hidden={loading || !!mediaError} className="absolute left-3 top-3 aspect-video w-1/3 max-w-56 overflow-hidden rounded-lg bg-black shadow-lg">
              <video ref={localVideoRef} className="h-full w-full object-cover" muted autoPlay playsInline />
              {!enabled.video && (
                <span className="absolute inset-0 grid place-items-center bg-black text-xs text-white">Camera off</span>
              )}
            </div>
        </div>
        <div role="group" aria-label="Your media" className="flex gap-3">
          {(["audio", "video"] as const).map((kind) => (
            <button
              key={kind}
              type="button"
              aria-label={kind === "audio" ? "Microphone" : "Camera"}
              aria-pressed={enabled[kind]}
              onClick={() => toggleMedia(kind)}
              className={`min-h-11 flex-1 rounded-lg px-2 text-sm font-semibold text-white ${enabled[kind] ? "bg-gray-700 hover:bg-gray-600" : "bg-red-800 hover:bg-red-700"}`}
            >
              {kind === "audio" ? "Mic" : "Camera"} {enabled[kind] ? "on" : "off"}
            </button>
          ))}
        </div>
      </div>

      <div className="w-full md:w-1/3 p-4 h-[50vh] md:h-[80vh] mt-3 flex flex-col bg-gray-800 rounded-lg shadow-lg max-h-[90vh] overflow-hidden">
        {/* Chat Messages */}
        <div className="flex-1 overflow-y-auto p-2 bg-gray-700 rounded-lg shadow-inner flex flex-col">
          <div className="flex flex-col gap-1">
            {messages.map((message, index) => {
              return message.role === "me" ? (
                <div
                  key={index}
                  className="bg-black text-white p-2 rounded-lg max-w-xs self-start transition-transform transform hover:scale-105"
                >
                  {message.message}
                </div>
              ) : (
                <div
                  key={index}
                  className="bg-gray-600 p-2 rounded-lg text-gray-300 max-w-xs self-end transition-transform transform hover:scale-105"
                >
                  {message.message}
                </div>
              );
            })}

            {/* Typing Indicator */}
            {isTyping && (
              <div className="self-end bg-gray-600 p-2 rounded-lg text-gray-300 max-w-xs animate-pulse">
                Typing...
              </div>
            )}
          </div>
        </div>

        {/* Message Input */}
        <form
          className="flex mt-2 gap-2"
          onSubmit={(event) => {
            event.preventDefault();
            if (!loading && newMessage.trim()) sendMessage();
          }}
        >
          <input
            disabled={loading}
            aria-label="Message"
            enterKeyHint="send"
            type="text"
            value={newMessage}
            maxLength={2000}
            onChange={handleTyping}
            placeholder="Type your message..."
            className="min-w-0 flex-1 border border-gray-600 rounded-lg p-2 bg-gray-700 text-white focus:outline-none focus:ring-2 focus:ring-blue-500 transition duration-200"
          />
          <button
            type="submit"
            aria-label="Send message"
            disabled={loading || !newMessage.trim()}
            className="bg-black text-white rounded-lg px-4 py-1 hover:bg-gray-800 transition duration-200"
          >
            <FaPaperPlane />
          </button>
        </form>
      </div>
    </div>
  );
};
export default WithSocket(VideoChat);
