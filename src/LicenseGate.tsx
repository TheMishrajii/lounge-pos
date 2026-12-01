import React, { useState, useEffect } from 'react';

interface LicenseGateProps {
  children: React.ReactNode;
}

interface LicenseRecord {
  businessName: string;
  active: boolean;
  validUntil: string;
}

type LicenseStatus = 'checking' | 'active' | 'locked' | 'unregistered';

export default function LicenseGate({ children }: LicenseGateProps) {
  const [status, setStatus] = useState<LicenseStatus>('checking');
  const [clientId, setClientId] = useState<string>(() => localStorage.getItem('APP_CLIENT_ID') || '');
  const [inputVal, setInputVal] = useState<string>('');

  const LICENSE_URL = `${import.meta.env.BASE_URL}license.json`;

  async function verifyLicense(targetId: string) {
    if (!targetId) {
      setStatus('unregistered');
      return;
    }

    try {
      const response = await fetch(`${LICENSE_URL}?t=${Date.now()}`);
      if (!response.ok) throw new Error('License file unreachable');

      const licenses: Record<string, LicenseRecord> = await response.json();
      const client = licenses[targetId];

      if (!client) {
        setStatus('locked');
        return;
      }

      const isDateValid = new Date(client.validUntil) >= new Date();
      if (client.active && isDateValid) {
        setStatus('active');
      } else {
        setStatus('locked');
      }
    } catch (err) {
      // Offline fallback: allow counter to work if internet disconnects
      console.warn('Network unreachable, defaulting to offline mode.');
      setStatus('active');
    }
  }

  useEffect(() => {
    if (clientId) {
      verifyLicense(clientId);
    } else {
      setStatus('unregistered');
    }
  }, [clientId]);

  const handleRegister = (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputVal.trim()) return;
    localStorage.setItem('APP_CLIENT_ID', inputVal.trim());
    setClientId(inputVal.trim());
  };

  if (status === 'checking') {
    return (
      <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '100vh', fontFamily: 'sans-serif' }}>
        <p>Verifying software license...</p>
      </div>
    );
  }

  if (status === 'unregistered') {
    return (
      <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '100vh', fontFamily: 'sans-serif', background: '#f5f5f5' }}>
        <div style={{ width: '380px', padding: '32px', background: '#fff', borderRadius: '10px', boxShadow: '0 4px 12px rgba(0,0,0,0.1)' }}>
          <h2 style={{ marginTop: 0 }}>Device Activation</h2>
          <p style={{ color: '#666', fontSize: '14px' }}>Enter the unique License Key issued for this counter:</p>
          <form onSubmit={handleRegister}>
            <input
              type="text"
              placeholder="e.g. SHOP001"
              value={inputVal}
              onChange={(e) => setInputVal(e.target.value)}
              style={{ width: '100%', boxSizing: 'border-box', padding: '12px', marginBottom: '16px', borderRadius: '6px', border: '1px solid #ccc' }}
            />
            <button
              type="submit"
              style={{ width: '100%', padding: '12px', background: '#2563eb', color: '#fff', border: 'none', borderRadius: '6px', fontWeight: 'bold', cursor: 'pointer' }}
            >
              Activate Counter
            </button>
          </form>
        </div>
      </div>
    );
  }

  if (status === 'locked') {
    return (
      <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '100vh', fontFamily: 'sans-serif', background: '#fff1f2' }}>
        <div style={{ width: '420px', padding: '32px', textAlign: 'center', background: '#fff', borderRadius: '10px', border: '1px solid #fda4af' }}>
          <h2 style={{ color: '#e11d48', marginTop: 0 }}>Terminal Access Suspended</h2>
          <p style={{ color: '#4b5563', lineHeight: '1.5' }}>
            The active service license for this terminal is expired or disabled.
          </p>
          <p style={{ fontSize: '14px', color: '#9ca3af' }}>Contact your software administrator to renew access.</p>
        </div>
      </div>
    );
  }

  return <>{children}</>;
}