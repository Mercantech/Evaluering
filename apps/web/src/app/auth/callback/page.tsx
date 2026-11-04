'use client';

import { Suspense, useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { finishMercantecLogin } from '@/lib/mercantecAuth';

function AuthCallbackInner() {
  const router = useRouter();
  const search = useSearchParams();
  const [error, setError] = useState('');

  useEffect(() => {
    const err = search.get('error');
    const errDesc = search.get('error_description');
    if (err) {
      setError(errDesc || err);
      return;
    }

    const code = search.get('code');
    const state = search.get('state');
    if (!code || !state) {
      setError('Manglende code/state i callback');
      return;
    }

    let cancelled = false;
    finishMercantecLogin(code, state)
      .then(() => {
        if (!cancelled) router.replace('/dashboard');
      })
      .catch((e) => {
        if (!cancelled) {
          setError(e instanceof Error ? e.message : 'Login mislykkedes');
        }
      });

    return () => {
      cancelled = true;
    };
  }, [router, search]);

  return (
    <section className="hero-join">
      <div className="panel stack">
        <h1>Logger ind…</h1>
        {error ? (
          <>
            <div className="error">{error}</div>
            <Link href="/login" className="btn">
              Prøv igen
            </Link>
          </>
        ) : (
          <p className="muted">Fuldfører Mercantec Auth…</p>
        )}
      </div>
    </section>
  );
}

export default function AuthCallbackPage() {
  return (
    <main className="shell">
      <div className="topbar">
        <Link href="/" className="brand">
          Eval <span>Platform</span>
        </Link>
      </div>
      <Suspense
        fallback={
          <section className="hero-join">
            <p className="muted">Logger ind…</p>
          </section>
        }
      >
        <AuthCallbackInner />
      </Suspense>
    </main>
  );
}
