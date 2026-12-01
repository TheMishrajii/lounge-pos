// src/auth.ts

export interface StaffAccount {
    id: string;
    name: string;
    pin: string;
    active: boolean;
    createdAt: string;
}

export interface UserSession {
    role: 'owner' | 'staff';
    name: string;
    id: string;
}

const STORAGE_KEYS = {
    OWNER_PIN: 'APP_OWNER_PIN',
    STAFF_ACCOUNTS: 'APP_STAFF_ACCOUNTS',
    CLIENT_ID: 'APP_CLIENT_ID',
};

export function getStoredClientId(): string {
    return localStorage.getItem(STORAGE_KEYS.CLIENT_ID) || 'SHOP001';
}

export function setStoredClientId(id: string): void {
    localStorage.setItem(STORAGE_KEYS.CLIENT_ID, id.trim().toUpperCase());
}

export function getOwnerPin(): string {
    return localStorage.getItem(STORAGE_KEYS.OWNER_PIN) || '1234';
}

export function setOwnerPin(newPin: string): void {
    localStorage.setItem(STORAGE_KEYS.OWNER_PIN, newPin.trim());
}

export function getStaffAccounts(): StaffAccount[] {
    const data = localStorage.getItem(STORAGE_KEYS.STAFF_ACCOUNTS);
    if (!data) {
        const defaultStaff: StaffAccount[] = [
            { id: 'staff_1', name: 'Cashier 1', pin: '0000', active: true, createdAt: new Date().toISOString() },
        ];
        localStorage.setItem(STORAGE_KEYS.STAFF_ACCOUNTS, JSON.stringify(defaultStaff));
        return defaultStaff;
    }
    try {
        return JSON.parse(data);
    } catch {
        return [];
    }
}

export function addStaffAccount(name: string, pin: string): StaffAccount {
    const accounts = getStaffAccounts();
    const newStaff: StaffAccount = {
        id: `staff_${Date.now()}`,
        name: name.trim(),
        pin: pin.trim(),
        active: true,
        createdAt: new Date().toISOString(),
    };
    accounts.push(newStaff);
    localStorage.setItem(STORAGE_KEYS.STAFF_ACCOUNTS, JSON.stringify(accounts));
    return newStaff;
}

export function deleteStaffAccount(id: string): void {
    const accounts = getStaffAccounts().filter((a) => a.id !== id);
    localStorage.setItem(STORAGE_KEYS.STAFF_ACCOUNTS, JSON.stringify(accounts));
}

export function toggleStaffStatus(id: string): void {
    const accounts = getStaffAccounts().map((a) => {
        if (a.id === id) return { ...a, active: !a.active };
        return a;
    });
    localStorage.setItem(STORAGE_KEYS.STAFF_ACCOUNTS, JSON.stringify(accounts));
}