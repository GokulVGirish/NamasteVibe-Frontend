import type { Socket } from "socket.io-client";
import { toast } from "sonner";

export default function ReportPartner({ socket, partner }: {
  socket: Socket | null;
  partner: string | null;
}) {
  return (
    <select
      aria-label="Report current partner by choosing a reason"
      className="rounded-lg bg-gray-900 px-2 py-2 text-sm text-white"
      value=""
      onChange={(event) => {
        const reason = event.target.value;
        if (!partner || !socket?.connected) return toast.error("No active match");
        if (!window.confirm("Send this reason, both session IDs and a private reference to the reported guest for moderation? No chat or video is included. You can block separately.")) return;
        socket.timeout(6000).emit("report", { to: partner, reason }, (error: Error | null, status: string) => {
          if (error) return toast.error("Could not confirm your report.");
          if (status === "saved") return toast.success("Report saved.");
          if (status === "duplicate") return toast.info("Already reported or pending.");
          if (status === "limited") return toast.info("Report limit reached. Try later.");
          toast.error("Report not saved. You can still block this partner.");
        });
      }}
    >
      <option value="" disabled>Report</option>
      <option value="spam">Spam</option>
      <option value="harassment">Harassment</option>
      <option value="sexual-content">Sexual content</option>
      <option value="child-safety">Child safety</option>
      <option value="other">Other</option>
    </select>
  );
}
