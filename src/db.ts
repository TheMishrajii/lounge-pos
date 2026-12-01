import Dexie, { type Table } from 'dexie';

export interface OrderItem {
    name: string;
    qty: number;
    price: number;
}

export interface OrderRecord {
    id?: number;
    invoiceNumber: number | string;
    date: string;
    paymentMode: string;
    totalAmount: number;
    cashierName: string;
    items: OrderItem[];
}

export class BusinessDatabase extends Dexie {
    orders!: Table<OrderRecord, number>;

    constructor() {
        super('LocalBusinessDB');
        this.version(1).stores({
            orders: '++id, invoiceNumber, date, paymentMode, totalAmount, cashierName'
        });
    }
}

export const db = new BusinessDatabase();

export async function saveOrder(orderData: Omit<OrderRecord, 'id' | 'date'> & { date?: string }) {
    try {
        return await db.orders.add({
            invoiceNumber: orderData.invoiceNumber || Date.now(),
            date: orderData.date || new Date().toISOString(),
            totalAmount: Number(orderData.totalAmount),
            paymentMode: orderData.paymentMode || 'cash',
            cashierName: orderData.cashierName || 'Staff',
            items: orderData.items || []
        });
    } catch (error) {
        console.error('Error saving order locally:', error);
    }
}

export async function getOrderHistory(): Promise<OrderRecord[]> {
    return await db.orders.reverse().toArray();
}