"use client";

import Link from "next/link";

export default function About() {
  return (
    <div className="min-h-screen bg-gradient-hero pt-28 pb-16 px-6 relative">
      {/* Background */}
      <div className="absolute inset-0 bg-gradient-glow pointer-events-none" />
      <div className="absolute top-20 right-0 w-96 h-96 bg-gradient-cool opacity-30 rounded-full blur-3xl" />
      
      <div className="max-w-4xl mx-auto relative z-10">
        <div className="text-center mb-16 animate-slide-up">
          <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-white shadow-md border border-gray-100 mb-6">
            <span className="text-sm text-accent font-medium">About Us</span>
          </div>
          
          <h1 className="text-5xl font-bold text-primary mb-4">
            About Rayzen
          </h1>
          <p className="text-xl text-secondary max-w-2xl mx-auto">
            Empowering medical professionals with AI-assisted X-ray analysis
          </p>
        </div>

        {/* About Content */}
        <div className="glass-card p-8 md:p-12 rounded-2xl animate-slide-up stagger-1">
          <div className="prose max-w-none">
            <h2 className="text-2xl font-semibold text-primary mb-4">
              Our Mission
            </h2>
            <p className="text-secondary mb-8">
              Rayzen is designed to help medical professionals analyze chest X-rays with the power of artificial intelligence. 
              Our advanced deep learning models are trained on thousands of medical images to provide accurate, 
              reliable analysis to support your clinical decision-making process.
            </p>

            <h2 className="text-2xl font-semibold text-primary mb-4 mt-8">
              Key Features
            </h2>
            <ul className="space-y-4 text-secondary mb-8">
              <li className="flex items-start gap-3">
                <svg className="w-6 h-6 text-accent shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                </svg>
                <span>AI-powered analysis with high accuracy rates</span>
              </li>
              <li className="flex items-start gap-3">
                <svg className="w-6 h-6 text-accent shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                </svg>
                <span>Fast results - get analysis in seconds</span>
              </li>
              <li className="flex items-start gap-3">
                <svg className="w-6 h-6 text-accent shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                </svg>
                <span>Secure and private - your data stays with you</span>
              </li>
              <li className="flex items-start gap-3">
                <svg className="w-6 h-6 text-accent shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                </svg>
                <span>Easy to use interface</span>
              </li>
              <li className="flex items-start gap-3">
                <svg className="w-6 h-6 text-accent shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                </svg>
                <span>Free to get started</span>
              </li>
            </ul>

            <h2 className="text-2xl font-semibold text-primary mb-4 mt-8">
              Important Note
            </h2>
            <div className="p-6 rounded-xl bg-amber-50 border border-amber-100">
              <p className="text-amber-700">
                Rayzen is designed to assist medical professionals, not replace them. 
                Always consult with a qualified healthcare provider for proper diagnosis and treatment. 
                This tool should be used as a supplementary aid in your clinical decision-making process.
              </p>
            </div>
          </div>

          {/* CTA */}
          <div className="mt-12 pt-8 border-t border-gray-100">
            <h3 className="text-xl font-semibold text-primary mb-4">
              Ready to get started?
            </h3>
            <div className="flex flex-col sm:flex-row gap-4">
              <Link href="/register" className="btn-primary">
                Create Free Account
              </Link>
              <Link href="/dashboard" className="btn-secondary">
                Go to Dashboard
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}