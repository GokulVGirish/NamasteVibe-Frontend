"use client";

import Link from "next/link";
import { useState, type ReactNode } from "react";

export default function ChatLayout({ children }: { children: ReactNode }) {
  const [adult, setAdult] = useState(false);
  const [agreed, setAgreed] = useState(false);
  const [confirmed, setConfirmed] = useState(false);

  // Mount the chat and its socket only after both confirmations.
  if (confirmed) return children;

  return (
    <main className="flex min-h-screen items-center justify-center bg-gradient-to-b from-gray-900 to-black px-4 pb-10 pt-32 text-gray-100 md:pt-40">
      <form
        className="w-full max-w-lg rounded-2xl border border-gray-700 bg-gray-800 p-6 shadow-xl sm:p-8"
        onSubmit={(event) => {
          event.preventDefault();
          if (adult && agreed) setConfirmed(true);
        }}
      >
        <p className="text-sm font-semibold text-blue-300">NAMASTEVIBE · 18+</p>
        <h1 className="mt-3 text-3xl font-bold">Before you chat</h1>
        <p className="mt-3 leading-7 text-gray-300">
          You’ll be paired with a stranger. Keep personal details private.
          You can leave or block a guest at any time.
        </p>
        <Link
          href="/guidelines"
          target="_blank"
          rel="noopener noreferrer"
          className="mt-4 inline-block text-blue-300 underline underline-offset-4"
        >
          Read the Community Guidelines (opens in a new tab)
        </Link>
        <p className="mt-3 text-sm leading-6 text-gray-300">
          We use a guest cookie for up to 30 days.{" "}
          <Link href="/privacy" target="_blank" rel="noopener noreferrer" className="text-blue-300 underline underline-offset-4">
            Read the privacy notice (opens in a new tab)
          </Link>
        </p>
        <div className="my-6 space-y-3">
          <label className="flex cursor-pointer items-start gap-3 py-2">
            <input type="checkbox" required checked={adult}
              onChange={(event) => setAdult(event.target.checked)}
              className="mt-0.5 h-5 w-5 shrink-0 accent-blue-500" />
            I confirm that I’m 18 or older.
          </label>
          <label className="flex cursor-pointer items-start gap-3 py-2">
            <input type="checkbox" required checked={agreed}
              onChange={(event) => setAgreed(event.target.checked)}
              className="mt-0.5 h-5 w-5 shrink-0 accent-blue-500" />
            I agree to follow the Community Guidelines.
          </label>
        </div>
        <button
          type="submit"
          disabled={!adult || !agreed}
          className="w-full rounded-lg bg-blue-600 px-5 py-3 font-semibold text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:bg-gray-700 disabled:text-gray-300"
        >
          Start matching
        </button>
        <Link href="/" className="mt-4 block py-2 text-center text-gray-300 hover:text-white">
          Back to home
        </Link>
      </form>
    </main>
  );
}
