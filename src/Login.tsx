// src/Login.tsx
import React, { useState, useEffect, useRef } from 'react';
import {
    getStoredClientId,
    setStoredClientId,
    getOwnerPin,
    getStaffAccounts,
    StaffAccount,
    UserSession,
} from './auth';

interface LoginProps {
    onLogin: (session: UserSession) => void;
}

export default function Login({ onLogin }: LoginProps) {
    const [role, setRole] = useState<'owner' | 'staff'>('staff');

    // Terminal Client ID state
    const [terminalId, setTerminalId] = useState(getStoredClientId());
    const [isEditingId, setIsEditingId] = useState(false);
    const [newIdInput, setNewIdInput] = useState(terminalId);

    // Staff state
    const [staffList, setStaffList] = useState<StaffAccount[]>([]);
    const [selectedStaffId, setSelectedStaffId] = useState('');
    const [staffPin, setStaffPin] = useState('');

    // Owner state
    const [ownerPin, setOwnerPin] = useState('');

    // Error & Retry state
    const [error, setError] = useState('');
    const [attempts, setAttempts] = useState(0);

    const staffPinRef = useRef<HTMLInputElement>(null);
    const ownerPinRef = useRef<HTMLInputElement>(null);

    useEffect(() => {
        const list = getStaffAccounts().filter((s) => s.active);
        setStaffList(list);
        if (list.length > 0) {
            setSelectedStaffId(list[0].id);
        }
    }, []);

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        setError('');

        if (role === 'owner') {
            const currentOwnerPin = getOwnerPin();
            if (ownerPin === currentOwnerPin) {
                onLogin({ role: 'owner', name: 'Store Owner', id: 'owner' });
            } else {
                setAttempts((prev) => prev + 1);
                setError('Incorrect Owner PIN. Please verify credentials.');
            }
        } else {
            if (staffList.length === 0) {
                setError('No staff accounts created yet. Log in as Owner to add staff.');
                return;
            }
            const staffMember = staffList.find((s) => s.id === selectedStaffId);
            if (!staffMember) {
                setError('Please select a valid cashier.');
                return;
            }
            if (staffPin === staffMember.pin) {
                onLogin({ role: 'staff', name: staffMember.name, id: staffMember.id });
            } else {
                setAttempts((prev) => prev + 1);
                setError(`Incorrect PIN for ${staffMember.name}. Please try again.`);
            }
        }
    };

    const handleRetry = () => {
        setError('');
        setOwnerPin('');
        setStaffPin('');
        if (role === 'owner') {
            ownerPinRef.current?.focus();
        } else {
            staffPinRef.current?.focus();
        }
    };

    const handleSaveClientId = (e: React.FormEvent) => {
        e.preventDefault();
        if (!newIdInput.trim()) return;
        setStoredClientId(newIdInput);
        setTerminalId(newIdInput.trim().toUpperCase());
        setIsEditingId(false);
    };

    return (
        <div
            style={{
                minHeight: '100vh',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                background: 'radial-gradient(ellipse at 50% 0%, #1e293b 0%, #090d16 100%)',
                fontFamily: 'Inter, system-ui, -apple-system, sans-serif',
                padding: '24px',
                boxSizing: 'border-box',
            }}
        >
            <div
                style={{
                    width: '100%',
                    maxWidth: '420px',
                    background: 'rgba(15, 23, 42, 0.85)',
                    backdropFilter: 'blur(20px)',
                    borderRadius: '16px',
                    border: '1px solid rgba(255, 255, 255, 0.08)',
                    boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.6), 0 0 0 1px rgba(255, 255, 255, 0.05)',
                    overflow: 'hidden',
                }}
            >
                {/* Terminal Header & Client ID Controls */}
                <div
                    style={{
                        padding: '24px 24px 18px',
                        textAlign: 'center',
                        borderBottom: '1px solid rgba(255, 255, 255, 0.06)',
                        position: 'relative',
                    }}
                >
                    {isEditingId ? (
                        <form onSubmit={handleSaveClientId} style={{ display: 'flex', gap: '8px', justifyContent: 'center', marginBottom: '12px' }}>
                            <input
                                type="text"
                                placeholder="CLIENT ID"
                                value={newIdInput}
                                onChange={(e) => setNewIdInput(e.target.value)}
                                autoFocus
                                style={{
                                    padding: '5px 10px',
                                    borderRadius: '6px',
                                    background: '#090d16',
                                    border: '1px solid #3b82f6',
                                    color: '#fff',
                                    fontSize: '12px',
                                    textTransform: 'uppercase',
                                    textAlign: 'center',
                                    outline: 'none',
                                }}
                            />
                            <button
                                type="submit"
                                style={{
                                    padding: '5px 10px',
                                    background: '#2563eb',
                                    color: '#fff',
                                    border: 'none',
                                    borderRadius: '6px',
                                    fontSize: '12px',
                                    fontWeight: 600,
                                    cursor: 'pointer',
                                }}
                            >
                                Save
                            </button>
                            <button
                                type="button"
                                onClick={() => setIsEditingId(false)}
                                style={{
                                    padding: '5px 10px',
                                    background: 'transparent',
                                    color: '#94a3b8',
                                    border: '1px solid #334155',
                                    borderRadius: '6px',
                                    fontSize: '12px',
                                    cursor: 'pointer',
                                }}
                            >
                                Cancel
                            </button>
                        </form>
                    ) : (
                        <div style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', marginBottom: '12px' }}>
                            <div
                                style={{
                                    display: 'inline-flex',
                                    alignItems: 'center',
                                    gap: '6px',
                                    padding: '4px 10px',
                                    borderRadius: '999px',
                                    background: 'rgba(34, 197, 94, 0.1)',
                                    border: '1px solid rgba(34, 197, 94, 0.2)',
                                    color: '#4ade80',
                                    fontSize: '11px',
                                    fontWeight: 600,
                                    letterSpacing: '0.5px',
                                    textTransform: 'uppercase',
                                }}
                            >
                                <span
                                    style={{
                                        width: '6px',
                                        height: '6px',
                                        borderRadius: '50%',
                                        background: '#22c55e',
                                        boxShadow: '0 0 8px #22c55e',
                                    }}
                                />
                                ID: {terminalId}
                            </div>
                            <button
                                type="button"
                                onClick={() => {
                                    setNewIdInput(terminalId);
                                    setIsEditingId(true);
                                }}
                                title="Change Client ID"
                                style={{
                                    background: 'transparent',
                                    border: 'none',
                                    color: '#64748b',
                                    fontSize: '11px',
                                    cursor: 'pointer',
                                    textDecoration: 'underline',
                                    padding: 0,
                                }}
                            >
                                Edit ID
                            </button>
                        </div>
                    )}

                    <h2
                        style={{
                            margin: '0 0 6px',
                            color: '#f8fafc',
                            fontSize: '22px',
                            fontWeight: 700,
                            letterSpacing: '-0.3px',
                        }}
                    >
                        Counter Terminal
                    </h2>
                    <p style={{ margin: 0, color: '#94a3b8', fontSize: '13px' }}>
                        Authenticate to access register & orders
                    </p>
                </div>

                {/* Content Body */}
                <div style={{ padding: '24px' }}>
                    {/* Role Selector Tabs */}
                    <div
                        style={{
                            display: 'grid',
                            gridTemplateColumns: '1fr 1fr',
                            background: '#090d16',
                            padding: '4px',
                            borderRadius: '10px',
                            marginBottom: '20px',
                            border: '1px solid rgba(255, 255, 255, 0.06)',
                        }}
                    >
                        <button
                            type="button"
                            onClick={() => {
                                setRole('staff');
                                setError('');
                            }}
                            style={{
                                padding: '9px 12px',
                                border: 'none',
                                borderRadius: '8px',
                                background: role === 'staff' ? '#2563eb' : 'transparent',
                                color: role === 'staff' ? '#ffffff' : '#94a3b8',
                                fontWeight: 600,
                                fontSize: '13px',
                                cursor: 'pointer',
                                transition: 'all 0.15s ease',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                gap: '6px',
                            }}
                        >
                            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"></path>
                                <circle cx="12" cy="7" r="4"></circle>
                            </svg>
                            Staff
                        </button>
                        <button
                            type="button"
                            onClick={() => {
                                setRole('owner');
                                setError('');
                            }}
                            style={{
                                padding: '9px 12px',
                                border: 'none',
                                borderRadius: '8px',
                                background: role === 'owner' ? '#2563eb' : 'transparent',
                                color: role === 'owner' ? '#ffffff' : '#94a3b8',
                                fontWeight: 600,
                                fontSize: '13px',
                                cursor: 'pointer',
                                transition: 'all 0.15s ease',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                gap: '6px',
                            }}
                        >
                            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                <rect x="3" y="11" width="18" height="11" rx="2" ry="2"></rect>
                                <path d="M7 11V7a5 5 0 0 1 10 0v4"></path>
                            </svg>
                            Shop Owner
                        </button>
                    </div>

                    <form onSubmit={handleSubmit}>
                        {role === 'staff' ? (
                            <>
                                {staffList.length > 0 ? (
                                    <>
                                        <div style={{ marginBottom: '16px' }}>
                                            <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, color: '#cbd5e1', marginBottom: '8px' }}>
                                                Select Staff Member
                                            </label>
                                            <select
                                                value={selectedStaffId}
                                                onChange={(e) => setSelectedStaffId(e.target.value)}
                                                style={{
                                                    width: '100%',
                                                    boxSizing: 'border-box',
                                                    padding: '11px 14px',
                                                    borderRadius: '10px',
                                                    border: '1px solid rgba(255, 255, 255, 0.12)',
                                                    background: '#090d16',
                                                    color: '#f8fafc',
                                                    fontSize: '14px',
                                                    outline: 'none',
                                                }}
                                            >
                                                {staffList.map((s) => (
                                                    <option key={s.id} value={s.id}>
                                                        {s.name}
                                                    </option>
                                                ))}
                                            </select>
                                        </div>

                                        <div style={{ marginBottom: '16px' }}>
                                            <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, color: '#cbd5e1', marginBottom: '8px' }}>
                                                Staff PIN
                                            </label>
                                            <input
                                                ref={staffPinRef}
                                                type="password"
                                                maxLength={6}
                                                placeholder="••••"
                                                value={staffPin}
                                                onChange={(e) => setStaffPin(e.target.value)}
                                                autoFocus
                                                style={{
                                                    width: '100%',
                                                    boxSizing: 'border-box',
                                                    padding: '11px 14px',
                                                    borderRadius: '10px',
                                                    border: '1px solid rgba(255, 255, 255, 0.12)',
                                                    background: '#090d16',
                                                    color: '#f8fafc',
                                                    fontSize: '18px',
                                                    letterSpacing: '6px',
                                                    textAlign: 'center',
                                                    outline: 'none',
                                                }}
                                            />
                                        </div>
                                    </>
                                ) : (
                                    <div style={{ padding: '16px', background: '#090d16', borderRadius: '8px', border: '1px solid #334155', color: '#94a3b8', fontSize: '13px', textAlign: 'center', marginBottom: '16px' }}>
                                        No staff accounts configured. Please log in as <strong>Shop Owner</strong> to add staff accounts in Settings.
                                    </div>
                                )}
                            </>
                        ) : (
                            <div style={{ marginBottom: '16px' }}>
                                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                                    <label style={{ fontSize: '12px', fontWeight: 600, color: '#cbd5e1' }}>
                                        Owner Master PIN
                                    </label>
                                    <span style={{ fontSize: '11px', color: '#64748b' }}>Default: 1234</span>
                                </div>
                                <input
                                    ref={ownerPinRef}
                                    type="password"
                                    maxLength={6}
                                    placeholder="••••"
                                    value={ownerPin}
                                    onChange={(e) => setOwnerPin(e.target.value)}
                                    autoFocus
                                    style={{
                                        width: '100%',
                                        boxSizing: 'border-box',
                                        padding: '11px 14px',
                                        borderRadius: '10px',
                                        border: '1px solid rgba(255, 255, 255, 0.12)',
                                        background: '#090d16',
                                        color: '#f8fafc',
                                        fontSize: '18px',
                                        letterSpacing: '6px',
                                        textAlign: 'center',
                                        outline: 'none',
                                    }}
                                />
                            </div>
                        )}

                        {/* Error Banner with Integrated Retry Button */}
                        {error && (
                            <div
                                style={{
                                    display: 'flex',
                                    alignItems: 'center',
                                    justifyContent: 'space-between',
                                    gap: '8px',
                                    padding: '10px 12px',
                                    borderRadius: '8px',
                                    background: 'rgba(239, 68, 68, 0.12)',
                                    border: '1px solid rgba(239, 68, 68, 0.25)',
                                    color: '#fca5a5',
                                    fontSize: '12px',
                                    marginBottom: '16px',
                                }}
                            >
                                <span>
                                    {error} {attempts > 0 ? `(${attempts})` : ''}
                                </span>
                                <button
                                    type="button"
                                    onClick={handleRetry}
                                    style={{
                                        background: '#ef4444',
                                        border: 'none',
                                        borderRadius: '6px',
                                        color: '#ffffff',
                                        fontWeight: 700,
                                        fontSize: '11px',
                                        padding: '5px 10px',
                                        cursor: 'pointer',
                                        display: 'flex',
                                        alignItems: 'center',
                                        gap: '4px',
                                        flexShrink: 0,
                                    }}
                                >
                                    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                                        <path d="M21.5 2v6h-6M21.34 15.57a10 10 0 1 1-.57-8.38l5.67-5.67" />
                                    </svg>
                                    Retry
                                </button>
                            </div>
                        )}

                        <button
                            type="submit"
                            style={{
                                width: '100%',
                                padding: '12px 16px',
                                borderRadius: '10px',
                                border: 'none',
                                background: 'linear-gradient(135deg, #2563eb 0%, #1d4ed8 100%)',
                                color: '#ffffff',
                                fontSize: '14px',
                                fontWeight: 700,
                                cursor: 'pointer',
                                boxShadow: '0 8px 20px -4px rgba(37, 99, 235, 0.45)',
                            }}
                        >
                            {role === 'owner' ? 'Unlock Owner Dashboard' : 'Open Counter'}
                        </button>
                    </form>

                    {/* Clean Reset Link */}
                    <div style={{ textAlign: 'center', marginTop: '16px' }}>
                        <button
                            type="button"
                            onClick={handleRetry}
                            style={{
                                background: 'transparent',
                                border: 'none',
                                color: '#64748b',
                                fontSize: '12px',
                                cursor: 'pointer',
                                textDecoration: 'none',
                            }}
                            onMouseEnter={(e) => ((e.target as HTMLElement).style.color = '#94a3b8')}
                            onMouseLeave={(e) => ((e.target as HTMLElement).style.color = '#64748b')}
                        >
                            Clear & Reset Form
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
}