// app/error.tsx
//
// Next.js ka special file — agar route mein kahin unhandled error aaye
// (crash ho jaye), to blank white screen ki jagah ye friendly UI dikhta hai.
'use client';

import { useEffect } from 'react';

export default function Error({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    // Production mein yahan error tracking service (Sentry, etc.) bhi call kar sakte ho
    console.error('Route error boundary caught:', error);
  }, [error]);

  return (
    <div className="flex flex-col items-center justify-center h-dvh bg-gray-950 px-6 text-center">
      <div className="w-14 h-14 rounded-2xl bg-red-950/50 border border-red-900 flex items-center justify-center mb-4">
        <span className="text-red-400 text-2xl">⚠</span>
      </div>
      <h2 className="text-gray-100 text-lg font-semibold mb-1.5">
        Something went wrong
      </h2>
      <p className="text-gray-400 text-sm max-w-sm mb-6">
        The app hit an unexpected error. This has been logged — try again, or
        refresh the page if the problem continues.
      </p>
      <div className="flex gap-3">
        <button
          onClick={reset}
          className="rounded-full bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-medium px-5 py-2.5 transition-colors"
        >
          Try again
        </button>
        <button
          onClick={() => window.location.reload()}
          className="rounded-full bg-gray-800 hover:bg-gray-700 text-gray-200 text-sm font-medium px-5 py-2.5 transition-colors"
        >
          Refresh page
        </button>
      </div>
    </div>
  );
}