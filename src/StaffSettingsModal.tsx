// src/StaffSettingsModal.tsx
import React, { useState, useEffect } from 'react';
import {
    getStaffAccounts,
    addStaffAccount,
    deleteStaffAccount,
    toggleStaffStatus,
    getOwnerPin,
    setOwnerPin,
    StaffAccount,
} from './auth';

interface StaffSettingsModalProps {
    isOpen: boolean;
    onClose: () => void;
}

export default function StaffSettingsModal({ isOpen, onClose }: StaffSettingsModalProps) {
    const [staffList, setStaffList] = useState<StaffAccount[]>([]);
    const [newStaffName, setNewStaffName] = useState('');
    const [newStaffPin, setNewStaffPin] = useState('');

    // Owner PIN state
    const [currentPin, setCurrentPin] = useState('');
    const [newPin, setNewPin] = useState('');
    const [pinFeedback, setPinFeedback] = useState<{ msg: string; success: boolean } | null>(null);

    useEffect(() => {
        if (isOpen) {
            setStaffList(getStaffAccounts());
            setPinFeedback(null);
        }
    }, [isOpen]);

    if (!isOpen) return null;

    const handleAddStaff = (e: React.FormEvent) => {
        e.preventDefault();
        if (!newStaffName.trim() || !newStaffPin.trim()) return;
        addStaffAccount(newStaffName, newStaffPin);
        setStaffList(getStaffAccounts());
        setNewStaffName('');
        setNewStaffPin('');
    };

    const handleDeleteStaff = (id: string) => {
        if (window.confirm('Delete this staff login?')) {
            deleteStaffAccount(id);
            setStaffList(getStaffAccounts());
        }
    };

    const handleToggleStaff = (id: string) => {
        toggleStaffStatus(id);
        setStaffList(getStaffAccounts());
    };

    const handleUpdateOwnerPin = (e: React.FormEvent) => {
        e.preventDefault();
        if (currentPin !== getOwnerPin()) {
            setPinFeedback({ msg: 'Current Master PIN is incorrect.', success: false });
            return;
        }
        if (newPin.length < 4) {
            setPinFeedback({ msg: 'New PIN must be at least 4 digits.', success: false });
            return;
        }
        setOwnerPin(newPin);
        setPinFeedback({ msg: 'Owner PIN updated successfully!', success: true });
        setCurrentPin('');
        setNewPin('');
    };

    return (
        <div
            style={{
                position: 'fixed',
                inset: 0,
                backgroundColor: 'rgba(0, 0, 0, 0.75)',
                backdropFilter: 'blur(6px)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                zIndex: 9999,
                padding: '20px',
            }}
        >
            <div
                style={{
                    width: '100%',
                    maxWidth: '640px',
                    maxHeight: '90vh',
                    backgroundColor: '#0f172a',
                    border: '1px solid #334155',
                    borderRadius: '16px',
                    color: '#f8fafc',
                    boxShadow: '0 25px 50px -12px rgba(0,0,0,0.6)',
                    display: 'flex',
                    flexDirection: 'column',
                    overflow: 'hidden',
                    fontFamily: 'Inter, system-ui, sans-serif',
                }}
            >
                {/* Modal Header */}
                <div style={{ padding: '18px 24px', borderBottom: '1px solid #334155', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <div>
                        <h3 style={{ margin: 0, fontSize: '18px' }}>Store & Staff Settings</h3>
                        <p style={{ margin: '2px 0 0', color: '#94a3b8', fontSize: '12px' }}>Configure cashier logins and security credentials</p>
                    </div>
                    <button
                        onClick={onClose}
                        style={{ background: 'transparent', border: 'none', color: '#94a3b8', fontSize: '20px', cursor: 'pointer' }}
                    >
                        ✕
                    </button>
                </div>

                {/* Scrollable Form Body */}
                <div style={{ padding: '24px', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '24px' }}>

                    {/* Section 1: Add & Manage Staff */}
                    <section style={{ background: '#1e293b', padding: '16px', borderRadius: '10px', border: '1px solid #334155' }}>
                        <h4 style={{ margin: '0 0 12px', fontSize: '14px', color: '#38bdf8' }}>Cashier / Staff Logins</h4>

                        {/* Add Staff Row */}
                        <form onSubmit={handleAddStaff} style={{ display: 'flex', gap: '8px', marginBottom: '16px', flexWrap: 'wrap' }}>
                            <input
                                type="text"
                                placeholder="Cashier Name (e.g. Rahul)"
                                value={newStaffName}
                                onChange={(e) => setNewStaffName(e.target.value)}
                                style={{ flex: 1, minWidth: '150px', padding: '10px 12px', background: '#090d16', border: '1px solid #475569', borderRadius: '6px', color: '#fff' }}
                            />
                            <input
                                type="password"
                                maxLength={6}
                                placeholder="4-digit PIN"
                                value={newStaffPin}
                                onChange={(e) => setNewStaffPin(e.target.value)}
                                style={{ width: '110px', padding: '10px 12px', background: '#090d16', border: '1px solid #475569', borderRadius: '6px', color: '#fff', textAlign: 'center' }}
                            />
                            <button
                                type="submit"
                                style={{ padding: '10px 16px', background: '#2563eb', color: '#fff', border: 'none', borderRadius: '6px', fontWeight: 600, cursor: 'pointer' }}
                            >
                                + Add Staff
                            </button>
                        </form>

                        {/* List */}
                        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '13px' }}>
                            <thead>
                                <tr style={{ textAlign: 'left', borderBottom: '1px solid #475569', color: '#94a3b8' }}>
                                    <th style={{ padding: '8px' }}>Name</th>
                                    <th style={{ padding: '8px' }}>PIN</th>
                                    <th style={{ padding: '8px' }}>Status</th>
                                    <th style={{ padding: '8px', textAlign: 'right' }}>Actions</th>
                                </tr>
                            </thead>
                            <tbody>
                                {staffList.length === 0 ? (
                                    <tr>
                                        <td colSpan={4} style={{ padding: '12px', textAlign: 'center', color: '#64748b' }}>No staff logins registered.</td>
                                    </tr>
                                ) : (
                                    staffList.map((s) => (
                                        <tr key={s.id} style={{ borderBottom: '1px solid #334155' }}>
                                            <td style={{ padding: '10px 8px', fontWeight: 600 }}>{s.name}</td>
                                            <td style={{ padding: '10px 8px', color: '#94a3b8', letterSpacing: '2px' }}>•••• ({s.pin})</td>
                                            <td style={{ padding: '10px 8px' }}>
                                                <button
                                                    onClick={() => handleToggleStaff(s.id)}
                                                    style={{
                                                        padding: '3px 8px',
                                                        borderRadius: '4px',
                                                        border: 'none',
                                                        fontSize: '11px',
                                                        fontWeight: 600,
                                                        cursor: 'pointer',
                                                        background: s.active ? 'rgba(34, 197, 94, 0.15)' : 'rgba(239, 68, 68, 0.15)',
                                                        color: s.active ? '#4ade80' : '#f87171',
                                                    }}
                                                >
                                                    {s.active ? 'Active' : 'Disabled'}
                                                </button>
                                            </td>
                                            <td style={{ padding: '10px 8px', textAlign: 'right' }}>
                                                <button
                                                    onClick={() => handleDeleteStaff(s.id)}
                                                    style={{ background: 'transparent', border: '1px solid #ef4444', color: '#ef4444', padding: '4px 8px', borderRadius: '4px', cursor: 'pointer', fontSize: '11px' }}
                                                >
                                                    Delete
                                                </button>
                                            </td>
                                        </tr>
                                    ))
                                )}
                            </tbody>
                        </table>
                    </section>

                    {/* Section 2: Owner Master PIN */}
                    <section style={{ background: '#1e293b', padding: '16px', borderRadius: '10px', border: '1px solid #334155' }}>
                        <h4 style={{ margin: '0 0 12px', fontSize: '14px', color: '#38bdf8' }}>Change Owner Master PIN</h4>
                        <form onSubmit={handleUpdateOwnerPin} style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', alignItems: 'center' }}>
                            <input
                                type="password"
                                placeholder="Current PIN"
                                maxLength={6}
                                value={currentPin}
                                onChange={(e) => setCurrentPin(e.target.value)}
                                style={{ width: '130px', padding: '10px', background: '#090d16', border: '1px solid #475569', borderRadius: '6px', color: '#fff', textAlign: 'center' }}
                            />
                            <input
                                type="password"
                                placeholder="New PIN"
                                maxLength={6}
                                value={newPin}
                                onChange={(e) => setNewPin(e.target.value)}
                                style={{ width: '130px', padding: '10px', background: '#090d16', border: '1px solid #475569', borderRadius: '6px', color: '#fff', textAlign: 'center' }}
                            />
                            <button
                                type="submit"
                                style={{ padding: '10px 16px', background: '#0284c7', color: '#fff', border: 'none', borderRadius: '6px', fontWeight: 600, cursor: 'pointer' }}
                            >
                                Update PIN
                            </button>
                        </form>
                        {pinFeedback && (
                            <p style={{ margin: '8px 0 0', fontSize: '12px', color: pinFeedback.success ? '#4ade80' : '#f87171' }}>
                                {pinFeedback.msg}
                            </p>
                        )}
                    </section>
                </div>

                {/* Modal Footer */}
                <div style={{ padding: '14px 24px', borderTop: '1px solid #334155', display: 'flex', justifyContent: 'flex-end', background: '#090d16' }}>
                    <button
                        onClick={onClose}
                        style={{ padding: '8px 18px', background: '#2563eb', color: '#fff', border: 'none', borderRadius: '6px', fontWeight: 600, cursor: 'pointer' }}
                    >
                        Done
                    </button>
                </div>
            </div>
        </div>
    );
}