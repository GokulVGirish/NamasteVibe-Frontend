import Link from "next/link";

export const metadata = {
  title: "Community Guidelines | NamasteVibe",
  description: "Rules for text and video chat and how to report or block a guest.",
};

const rules = [
  {
    title: "Respect the person you meet",
    body: "Ask which language works for both of you. Don’t mock accents or attack anyone over caste, religion, region, gender, sexuality or disability. Threats, slurs and harassment are never welcome.",
  },
  {
    title: "Keep chats non-sexual",
    body: "No nudity, sexual acts, explicit messages or requests for intimate images. If someone says no or wants to leave, stop. Never pressure anyone to turn on a camera.",
  },
  {
    title: "Protect each other’s privacy",
    body: "Keep addresses, phone numbers and identity documents private. Check what’s visible behind you on camera. Don’t record, screenshot or share a conversation without permission.",
  },
  {
    title: "No scams or impersonation",
    body: "Don’t pose as someone else, solicit payments or send spam. Never share an OTP, UPI PIN or password. Leave if someone asks you to scan a payment QR code or install an app.",
  },
];

export default function Guidelines() {
  return (
    <main className="min-h-screen bg-gradient-to-b from-gray-900 to-black px-5 pb-16 pt-28 text-gray-200 md:pt-40">
      <article className="mx-auto max-w-2xl">
        <p className="text-sm font-semibold tracking-wide text-blue-300">TEXT &amp; VIDEO · 18+</p>
        <h1 className="mt-3 text-3xl font-bold text-white sm:text-4xl">Community Guidelines</h1>
        <p className="mt-4 leading-7">
          You must be 18 or older to use NamasteVibe. If you think someone is under 18,
          choose <strong>Report → Child safety</strong> and leave the chat.
          Don’t ask them for proof of age or save images.
        </p>
        <section className="my-8 rounded-2xl border border-blue-400/30 bg-blue-950/40 p-5">
          <h2 className="text-xl font-semibold text-white">If a chat feels unsafe</h2>
          <p className="mt-3 leading-7">
            Choose <strong>Next</strong> to leave immediately or <strong>Block guest</strong> to
            leave and prevent another match. Blocks can reset if either guest changes
            browsers, clears cookies or the server restarts.
          </p>
          <p className="mt-3 leading-7">
            If you feel safe doing so, select <strong>Report</strong> before leaving.
            Choose a reason and confirm. Reports include the reason, time, session IDs
            and a private reference to the reported guest. They contain no chat messages
            or video. Reporting leaves the chat open. Moderators can suspend a guest
            for 24 hours after review.
          </p>
        </section>
        <div className="divide-y divide-gray-800">
          {rules.map(({ title, body }) => (
            <section key={title} className="py-5">
              <h2 className="text-xl font-semibold text-white">{title}</h2>
              <p className="mt-2 leading-7 text-gray-300">{body}</p>
            </section>
          ))}
        </div>
        <Link className="mt-6 inline-block rounded-lg bg-blue-600 px-5 py-3 font-semibold text-white hover:bg-blue-700" href="/">
          Back to home
        </Link>
      </article>
    </main>
  );
}
