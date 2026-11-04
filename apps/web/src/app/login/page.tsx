'use client';

import { useState } from 'react';
import Link from 'next/link';
import { startMercantecLogin } from '@/lib/mercantecAuth';

export default function LoginPage() {
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function onLogin() {
    setLoading(true);
    setError('');
    try {
      await startMercantecLogin();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Kunne ikke starte login');
      setLoading(false);
    }
  }

  return (
    <main className="shell">
      <div className="topbar">
        <Link href="/" className="brand">
          Eval <span>Platform</span>
        </Link>
      </div>
      <section className="hero-join">
        <div>
          <h1>Underviser-login</h1>
          <p>
            Log ind med Mercantec Auth (skolemail, Google, passkey m.m.).
          </p>
        </div>
        <div className="panel stack">
          {error ? <div className="error">{error}</div> : null}
          <button
            className="btn"
            type="button"
            disabled={loading}
            onClick={() => void onLogin()}
          >
            {loading ? 'Sender dig til login…' : 'Log ind med Mercantec'}
          </button>
          <p className="muted" style={{ margin: 0, fontSize: '0.9rem' }}>
            Du sendes til auth.mercantec.tech og tilbage hertil efter login.
          </p>
        </div>
      </section>
    </main>
  );
}
