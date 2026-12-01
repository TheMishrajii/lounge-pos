import React, { useState, useEffect } from 'react';

interface ClientLicense {
    businessName: string;
    active: boolean;
    validUntil: string;
}

export default function SuperAdmin() {
    const [isAuthenticated, setIsAuthenticated] = useState(false);
    const [adminPass, setAdminPass] = useState('');
    const [licenses, setLicenses] = useState<Record<string, ClientLicense>>({});
    const [copied, setCopied] = useState(false);

    // New Client Form State
    const [newId, setNewId] = useState('');
    const [newName, setNewName] = useState('');
    const [newDays, setNewDays] = useState('30');

    const MASTER_PASSWORD = 'Babaji'; // Change this to your private password

    useEffect(() => {
        // Load existing licenses from public/license.json
        fetch(`${import.meta.env.BASE_URL}license.json?t=${Date.now()}`)
            .then((res) => res.json())
            .then((data) => setLicenses(data))
            .catch((err) => console.error('Failed to load licenses:', err));
    }, []);

    const handleAuth = (e: React.FormEvent) => {
        e.preventDefault();
        if (adminPass === MASTER_PASSWORD) setIsAuthenticated(true);
        else alert('Invalid Master Password');
    };

    const toggleClient = (id: string) => {
        setLicenses((prev) => ({
            ...prev,
            [id]: { ...prev[id], active: !prev[id].active }
        }));
    };

    const extendDays = (id: string, days: number) => {
        const current = new Date(licenses[id].validUntil);
        const updated = new Date(current.setDate(current.getDate() + days)).toISOString().slice(0, 10);
        setLicenses((prev) => ({
            ...prev,
            [id]: { ...prev[id], validUntil: updated, active: true }
        }));
    };

    const addClient = (e: React.FormEvent) => {
        e.preventDefault();
        if (!newId.trim() || !newName.trim()) return;

        const expiry = new Date();
        expiry.setDate(expiry.getDate() + Number(newDays));

        setLicenses((prev) => ({
            ...prev,
            [newId.trim().toUpperCase()]: {
                businessName: newName.trim(),
                active: true,
                validUntil: expiry.toISOString().slice(0, 10)
            }
        }));

        setNewId('');
        setNewName('');
    };

    const copyJson = () => {
        navigator.clipboard.writeText(JSON.stringify(licenses, null, 2));
        setCopied(true);
        setTimeout(() => setCopied(false), 2500);
    };

    if (!isAuthenticated) {
        return (
            <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '100vh', background: '#0f172a', fontFamily: 'sans-serif' }}>
                <form onSubmit={handleAuth} style={{ width: '320px', padding: '28px', background: '#1e293b', borderRadius: '8px', color: '#fff' }}>
                    <h3 style={{ marginTop: 0 }}>Super Admin Access</h3>
                    <input
                        type="password"
                        placeholder="Enter Master Passcode"
                        value={adminPass}
                        onChange={(e) => setAdminPass(e.target.value)}
                        style={{ width: '100%', boxSizing: 'border-box', padding: '10px', marginBottom: '12px', borderRadius: '4px', border: '1px solid #475569', background: '#0f172a', color: '#fff' }}
                    />
                    <button type="submit" style={{ width: '100%', padding: '10px', background: '#2563eb', color: '#fff', border: 'none', borderRadius: '4px', fontWeight: 'bold' }}>
                        Enter Admin Panel
                    </button>
                </form>
            </div>
        );
    }

    return (
        <div style={{ padding: '32px', maxWidth: '1000px', margin: '0 auto', fontFamily: 'sans-serif' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '2px solid #e2e8f0', paddingBottom: '16px' }}>
                <div>
                    <h1 style={{ margin: 0, fontSize: '24px' }}>Client Licensing Console</h1>
                    <p style={{ color: '#64748b', margin: '4px 0 0 0' }}>Manage client status, subscriptions, and kill-switches</p>
                </div>
                <button
                    onClick={copyJson}
                    style={{ padding: '10px 16px', background: copied ? '#16a34a' : '#0f172a', color: '#fff', border: 'none', borderRadius: '6px', fontWeight: 600, cursor: 'pointer' }}
                >
                    {copied ? '✓ JSON Copied to Clipboard!' : 'Copy license.json Config'}
                </button>
            </div>

            {/* Onboard New Client Form */}
            <div style={{ background: '#f8fafc', border: '1px solid #e2e8f0', padding: '20px', borderRadius: '8px', margin: '24px 0' }}>
                <h3 style={{ margin: '0 0 12px 0' }}>Register New Client</h3>
                <form onSubmit={addClient} style={{ display: 'flex', gap: '12px', flexWrap: 'wrap' }}>
                    <input
                        placeholder="Client ID (e.g. SHOP003)"
                        value={newId}
                        onChange={(e) => setNewId(e.target.value)}
                        style={{ padding: '8px 12px', border: '1px solid #cbd5e1', borderRadius: '4px' }}
                    />
                    <input
                        placeholder="Business Name (e.g. Royal Cafe)"
                        value={newName}
                        onChange={(e) => setNewName(e.target.value)}
                        style={{ padding: '8px 12px', border: '1px solid #cbd5e1', borderRadius: '4px', flex: 1 }}
                    />
                    <select value={newDays} onChange={(e) => setNewDays(e.target.value)} style={{ padding: '8px 12px', border: '1px solid #cbd5e1', borderRadius: '4px' }}>
                        <option value="30">30 Days</option>
                        <option value="90">90 Days</option>
                        <option value="365">1 Year</option>
                    </select>
                    <button type="submit" style={{ padding: '8px 16px', background: '#2563eb', color: '#fff', border: 'none', borderRadius: '4px', fontWeight: 600, cursor: 'pointer' }}>
                        + Add Client
                    </button>
                </form>
            </div>

            {/* Client List Table */}
            <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
                <thead>
                    <tr style={{ background: '#f1f5f9', borderBottom: '2px solid #cbd5e1' }}>
                        <th style={{ padding: '12px' }}>Client ID</th>
                        <th style={{ padding: '12px' }}>Business Name</th>
                        <th style={{ padding: '12px' }}>Status</th>
                        <th style={{ padding: '12px' }}>Expires On</th>
                        <th style={{ padding: '12px' }}>Remote Actions</th>
                    </tr>
                </thead>
                <tbody>
                    {Object.entries(licenses).map(([id, info]) => {
                        const isExpired = new Date(info.validUntil) < new Date();
                        return (
                            <tr key={id} style={{ borderBottom: '1px solid #e2e8f0' }}>
                                <td style={{ padding: '12px', fontWeight: 'bold' }}>{id}</td>
                                <td style={{ padding: '12px' }}>{info.businessName}</td>
                                <td style={{ padding: '12px' }}>
                                    <span style={{ padding: '4px 8px', borderRadius: '4px', fontSize: '12px', fontWeight: 'bold', background: info.active && !isExpired ? '#dcfce7' : '#fee2e2', color: info.active && !isExpired ? '#15803d' : '#b91c1c' }}>
                                        {info.active && !isExpired ? 'ACTIVE' : 'SUSPENDED'}
                                    </span>
                                </td>
                                <td style={{ padding: '12px' }}>{info.validUntil}</td>
                                <td style={{ padding: '12px', display: 'flex', gap: '8px' }}>
                                    <button
                                        onClick={() => toggleClient(id)}
                                        style={{ padding: '6px 12px', border: 'none', borderRadius: '4px', cursor: 'pointer', background: info.active ? '#ef4444' : '#22c55e', color: '#fff', fontSize: '12px' }}
                                    >
                                        {info.active ? 'Block / Lock' : 'Activate'}
                                    </button>
                                    <button
                                        onClick={() => extendDays(id, 30)}
                                        style={{ padding: '6px 12px', border: '1px solid #cbd5e1', borderRadius: '4px', cursor: 'pointer', background: '#fff', fontSize: '12px' }}
                                    >
                                        +30 Days
                                    </button>
                                </td>
                            </tr>
                        );
                    })}
                </tbody>
            </table>
        </div>
    );
}