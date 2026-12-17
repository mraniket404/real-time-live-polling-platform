import type { ReactNode } from 'react';

import {
  AudioLines,
  ArrowUpRight,
  MessageCircle,
  BarChart3,
} from 'lucide-react';

import { Link } from 'react-router-dom';

import { BrandLogo } from '../common/BrandLogo';

import './AuthLayout.css';

interface AuthLayoutProps {
  children: ReactNode;
}

export function AuthLayout({
  children,
}: AuthLayoutProps) {
  return (
    <main className="auth-layout">

      <div className="auth-shell">

        {/* Desktop branding panel */}

        <aside className="auth-brand-panel">

          <Link
            to="/"
            aria-label="LivePoll home"
            className="relative z-10 self-start"
          >
            <BrandLogo variant="dark" />
          </Link>

          {/* Decorative illustration */}

          <div
            aria-hidden="true"
            className="auth-brand-visual"
          >
            <div className="relative aspect-square w-full max-w-[360px]">

              {[100, 80, 60, 40].map((size) => (
                <div
                  key={size}
                  style={{
                    width: `${size}%`,
                    height: `${size}%`,
                  }}
                  className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 rounded-full border border-pear/20"
                />
              ))}

              <div className="absolute left-1/2 top-1/2 flex size-20 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-pear text-forest shadow-floating">

                <AudioLines
                  size={40}
                  strokeWidth={2}
                />

              </div>

              <div className="absolute left-0 top-[25%] -rotate-6 rounded-2xl bg-clay px-3 py-3 text-forest">

                <div className="flex items-center gap-2">

                  <MessageCircle size={18} />

                  <span className="text-xs font-bold">
                    Your voice
                  </span>

                </div>

              </div>

              <div className="absolute right-0 top-[14%] rotate-6 rounded-2xl bg-pear px-3 py-3 text-forest">

                <div className="flex items-center gap-2">

                  <BarChart3 size={18} />

                  <span className="text-xs font-bold">
                    Real impact
                  </span>

                </div>

              </div>

              <div className="absolute bottom-[15%] right-[12%] flex size-11 items-center justify-center rounded-full bg-white text-forest">

                <ArrowUpRight size={22} />

              </div>

              <div className="absolute left-[22%] top-[8%] size-4 rounded-full bg-clay" />

              <div className="absolute bottom-[18%] left-[15%] size-3 rounded-full bg-pear" />

            </div>
          </div>

          {/* Brand content */}

          <div>

            <p className="mb-4 text-xs font-bold uppercase tracking-widest text-pear">
              Built for meaningful interactions
            </p>

            <h2 className="auth-brand-heading">
              Every voice
              <br />

              <span className="text-pear">
                matters.
              </span>
            </h2>

            <p className="mt-5 max-w-md text-sm leading-relaxed text-white/70">
              Ask better questions, connect with your
              audience and turn every response into
              meaningful insights.
            </p>

          </div>

          <div className="mt-8 border-t border-white/10 pt-5">

            <p className="text-xs text-white/50">
              LivePoll — Real-time audience engagement
            </p>

          </div>

        </aside>

        {/* Authentication form section */}

        <section className="auth-content">

          <div className="auth-mobile-logo">

            <Link
              to="/"
              aria-label="LivePoll home"
            >
              <BrandLogo />
            </Link>

          </div>

          <div className="auth-form-wrapper">

            <div className="auth-form-container animate-fade-in">

              {children}

            </div>

          </div>

          <footer className="auth-footer">
            LivePoll · Every voice matters.
          </footer>

        </section>

      </div>

    </main>
  );
}