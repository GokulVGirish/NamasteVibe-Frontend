import Link from "next/link";

export const metadata = { title: "Privacy Notice | NamasteVibe" };

const sections = [
  {
    title: "Guest identity",
    body: "When you start matching, we set a browser cookie for up to 30 days. It lets us recognise this browser after a refresh, keep guests apart after a block and check suspensions. Your partner receives a separate chat ID that changes when you reconnect. The age confirmation stays in the page while you use it. We don’t ask for a date of birth.",
  },
  {
    title: "Messages and typing",
    body: "Our server receives your messages and typing signals and forwards them to your current partner. The app keeps the visible conversation in browser memory. It doesn’t save a chat transcript in the reports database. Your partner can still copy messages or capture their screen.",
  },
  {
    title: "Camera, microphone and network",
    body: "Video chat uses your camera and microphone with browser permission. WebRTC may connect you directly to your partner or use a relay. Your partner and connection services may see your IP address. Keep identifying details out of view. You can revoke camera and microphone access in your browser settings.",
  },
  {
    title: "Reports and blocks",
    body: "When you report someone, we store the reason, time, both chat IDs and a private reference to the reported guest. Moderators can review reports and record decisions, including a 24-hour suspension. Reports exclude messages, audio and video. Report records currently have no automatic deletion date. Guest blocks are held in server memory and may reset when the server restarts.",
  },
  {
    title: "Your choices",
    body: "You can leave a chat at any time. Clearing this site’s cookies removes the guest identifier from your browser and can reset blocks. It doesn’t erase reports already submitted.",
  },
];

export default function PrivacyNotice() {
  return (
    <main className="min-h-screen bg-gradient-to-b from-gray-900 to-black px-5 pb-16 pt-28 text-gray-200 md:pt-40">
      <article className="mx-auto max-w-2xl">
        <h1 className="text-3xl font-bold text-white sm:text-4xl">Privacy Notice</h1>
        <p className="my-5 text-lg leading-7 text-blue-200">
          You can chat without giving your name. Here’s what happens to your data when you connect with a stranger.
        </p>
        <div className="divide-y divide-gray-800">
          {sections.map(({ title, body }) => (
            <section key={title} className="py-5">
              <h2 className="text-xl font-semibold text-white">{title}</h2>
              <p className="mt-2 leading-7 text-gray-300">{body}</p>
            </section>
          ))}
        </div>
        <nav className="mt-6 flex flex-wrap gap-6 text-blue-300 underline underline-offset-4">
          <Link href="/">Back to home</Link>
          <Link href="/guidelines">Community Guidelines</Link>
        </nav>
      </article>
    </main>
  );
}
