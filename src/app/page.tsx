import Image from "next/image";
import { IoChatbubbleEllipsesOutline } from "react-icons/io5";
import { MdSlowMotionVideo } from "react-icons/md";
import friendsImg from "/public/friends.jpg";
import Link from "next/link";

export default function HomePage() {
  return (
    <div className="flex justify-center items-center min-h-screen bg-gradient-to-b from-gray-900 to-black text-white px-4 pt-24 pb-8">
      {/* Main Container */}
      <div className="relative  flex flex-col items-center space-y-8 pb-6    bg-opacity-90 max-w-5xl w-full shadow-2xl rounded-3xl bg-gradient-to-br from-gray-800 to-black backdrop-blur-md">
        {/* Image Section */}
        <div className="relative w-full rounded-t-lg rounded-b-md h-72 overflow-hidden shadow-lg  ">
          <Image
            src={friendsImg}
            alt="Friends"
            className="object-center object-cover w-full h-full"
          />
        </div>

        {/* Welcome Text */}
        <h2 className="text-4xl font-extrabold text-center leading-tight">
          Welcome to{" "}
          <span className="text-transparent bg-clip-text bg-gradient-to-r from-blue-400 to-purple-500">
            NamasteVibe
          </span>
        </h2>

        {/* Description */}
        <p className="text-center text-lg leading-relaxed text-gray-300 px-6 md:px-10 max-w-2xl mx-auto">
          <span className="font-semibold text-white">
            Discover connections, no app required!
          </span>
          <br className="hidden sm:block" />
          <span className="text-gray-400">
            {" "}Meet someone new in a one-on-one text or video chat.
            You can join as a guest without sharing your name.
          </span>
        </p>

        <p className="text-center text-sm text-gray-300">
          <strong>Adults only (18+).</strong> Before chatting, read our{" "}
          <Link
            href="/guidelines"
            className="text-blue-300 underline underline-offset-4 hover:text-blue-200"
          >
            Community Guidelines
          </Link>{" "}and{" "}
          <Link href="/privacy" className="text-blue-300 underline underline-offset-4 hover:text-blue-200">
            Privacy Notice
          </Link>.
        </p>

        {/* Action Buttons */}
        <div className="flex gap-6">
          <Link
            href="/chat/text"
            className="flex items-center gap-3 bg-gradient-to-r from-blue-600 to-purple-600 px-5 py-3 rounded-md shadow-lg text-white font-semibold transition-transform transform hover:scale-105 hover:shadow-2xl"
          >
            <IoChatbubbleEllipsesOutline className="text-2xl" />
            Text Chat
          </Link>
          <Link
            className="flex items-center gap-3 bg-gradient-to-r from-purple-600 to-pink-600 px-5 py-3 rounded-md shadow-lg text-white font-semibold transition-transform transform hover:scale-105 hover:shadow-2xl"
            href="/chat/video"
          >
            <MdSlowMotionVideo className="text-2xl" />
            Video Chat
          </Link>
        </div>
      </div>
    </div>
  );
}
