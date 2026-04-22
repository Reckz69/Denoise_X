"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { authStorage, api, User } from "@/lib/api";

export default function Feedback() {
  const router = useRouter();
  const [user, setUser] = useState<User | null>(null);
  const [email, setEmail] = useState("");
  const [liked, setLiked] = useState("");
  const [improvement, setImprovement] = useState("");
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    const token = authStorage.getToken();
    if (token) {
      api.auth.getMe().then(setUser).catch(() => setUser(null));
    }
  }, []);

  useEffect(() => {
    if (user?.email) {
      setEmail(user.email);
    }
  }, [user]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError("");
    setSuccess(false);

    try {
      await api.feedback.submit({ email, liked, improvement });
      setSuccess(true);
      setLiked("");
      setImprovement("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to send feedback");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-white relative overflow-hidden">
      {/* Paint Brush Sprinkle Effect */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-10 left-[15%] w-24 h-24 bg-teal-400/20 rounded-full" />
        <div className="absolute top-32 right-[20%] w-20 h-20 bg-emerald-400/20 rounded-full" />
        <div className="absolute bottom-40 left-[10%] w-16 h-16 bg-teal-500/15 rounded-full" />
        <div className="absolute bottom-20 right-[15%] w-20 h-20 bg-cyan-400/15 rounded-full" />
        <div className="absolute top-16 left-[30%] w-2 h-2 bg-teal-600/40 rounded-full" />
        <div className="absolute top-24 left-[8%] w-2.5 h-2.5 bg-emerald-500/40 rounded-full" />
        <div className="absolute top-40 left-[40%] w-2 h-2 bg-teal-500/35 rounded-full" />
        <div className="absolute top-20 right-[35%] w-3 h-3 bg-cyan-600/30 rounded-full" />
        <div className="absolute top-[50%] right-[10%] w-2.5 h-2.5 bg-emerald-500/35 rounded-full" />
        <div className="absolute top-[60%] left-[20%] w-2 h-2 bg-teal-500/40 rounded-full" />
        <div className="absolute bottom-[30%] left-[35%] w-3 h-3 bg-cyan-600/25 rounded-full" />
        <div className="absolute bottom-[20%] right-[30%] w-2 h-2 bg-emerald-600/30 rounded-full" />
        <div className="absolute top-[75%] right-[15%] w-2.5 h-2.5 bg-teal-500/30 rounded-full" />
        <div className="absolute bottom-[15%] left-[55%] w-2 h-2 bg-teal-600/30 rounded-full" />
        <div className="absolute top-[30%] left-[60%] w-4 h-4 bg-teal-400/15 rounded-full" />
      </div>

      <div className="relative z-10 pt-12 pb-12 md:pt-20 md:pb-20 px-4 md:px-6">
        <div className="max-w-2xl mx-auto">
          {/* Header */}
          <div className="text-center mb-10 animate-slide-up">
            <Link href="/" className="inline-flex items-center gap-3 mb-6">
              <div className="w-12 h-12 rounded-xl bg-gradient-primary flex items-center justify-center shadow-lg shadow-teal-500/20">
                <svg className="w-6 h-6 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M9 3v2m6-2v2M9 19v2m6-2v2M5 9H3m2 6H3m18-6h-2m2 6h-2M7 19h10a2 2 0 002-2V7a2 2 0 00-2-2H7a2 2 0 00-2 2v10a2 2 0 002 2z" />
                </svg>
              </div>
            </Link>
            <h1 className="text-3xl md:text-4xl font-bold text-slate-900 mb-3">
              We Value Your Feedback
            </h1>
            <p className="text-slate-600">
              Help us improve Rayzen by sharing your thoughts
            </p>
          </div>

          {/* Form Card */}
          <div className="glass-card p-8 rounded-2xl animate-slide-up stagger-1">
            {success && (
              <div className="mb-6 p-4 rounded-xl bg-green-50 border border-green-100">
                <p className="text-sm text-green-600 flex items-center gap-2">
                  <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                  </svg>
                  Thank you for your feedback! We appreciate your input.
                </p>
              </div>
            )}

            {error && (
              <div className="mb-6 p-4 rounded-xl bg-red-50 border border-red-100">
                <p className="text-sm text-red-600">{error}</p>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-6">
              {/* Email */}
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">
                  Your Email
                </label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                  className="input-premium"
                  placeholder="your@email.com"
                  disabled={!!user?.email}
                />
                {user?.email && (
                  <p className="text-xs text-slate-500 mt-1">
                    Signed in as {user.email}
                  </p>
                )}
              </div>

              {/* What they loved */}
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">
                  What did you love about Rayzen?
                </label>
                <textarea
                  value={liked}
                  onChange={(e) => setLiked(e.target.value)}
                  required
                  rows={4}
                  className="input-premium resize-none"
                  placeholder="Tell us what features you liked, what worked well for you..."
                />
              </div>

              {/* Improvements */}
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">
                  What would you like to see improved?
                </label>
                <textarea
                  value={improvement}
                  onChange={(e) => setImprovement(e.target.value)}
                  required
                  rows={4}
                  className="input-premium resize-none"
                  placeholder="Share your suggestions, constructive criticism, or features you'd like to see..."
                />
              </div>

              <button
                type="submit"
                disabled={loading}
                className="btn-primary w-full flex items-center justify-center gap-2"
              >
                {loading ? (
                  <>
                    <div className="spinner" />
                    Sending...
                  </>
                ) : (
                  <>
                    <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8" />
                    </svg>
                    Send Feedback
                  </>
                )}
              </button>
            </form>

            <p className="mt-6 text-center text-sm text-slate-500">
              <Link href="/" className="text-teal-600 hover:underline">
                Back to Home
              </Link>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
