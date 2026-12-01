import { db } from './db';

export async function exportOrdersToCsv() {
    const orders = await db.orders.toArray();
    if (!orders || orders.length === 0) {
        alert('No order history available to export.');
        return;
    }

    const headers = ['Invoice No', 'Date', 'Cashier', 'Payment Mode', 'Total Amount'];
    const rows = orders.map((o) => [
        o.invoiceNumber,
        new Date(o.date).toLocaleDateString(),
        `"${o.cashierName || 'Staff'}"`,
        o.paymentMode,
        o.totalAmount
    ]);

    const csvContent = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);

    const link = document.createElement('a');
    link.href = url;
    link.download = `Sales_Backup_${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
}