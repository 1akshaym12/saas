/**
 * ============================================================================
 * TradeSync SaaS — CSV Document Generation
 * ============================================================================
 * 
 * Shared utility for generating downloadable CSV reports.
 * Supports:
 *   - Full trade execution reports (all traders)
 *   - Individual subscriber trade reports
 *   - Daily P&L summary reports
 *   - Order status reports
 *   - Billing & subscription reports
 * 
 * ============================================================================
 */

// ─── CSV Builder ────────────────────────────────────────────────────────────

/**
 * Escape a CSV field value to handle commas, quotes, and newlines.
 * @param {*} value - Field value to escape
 * @returns {string} Escaped CSV-safe string
 */
function escapeCSVField(value) {
    if (value === null || value === undefined) return '';
    const str = String(value);
    if (str.includes(',') || str.includes('"') || str.includes('\n') || str.includes('\r')) {
        return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
}

/**
 * Generate a CSV string from headers and rows.
 * @param {string[]} headers - Column header names
 * @param {Array<Array>} rows - Array of row arrays
 * @returns {string} Complete CSV string
 */
function generateCSV(headers, rows) {
    const headerLine = headers.map(escapeCSVField).join(',');
    const dataLines = rows.map(row => row.map(escapeCSVField).join(','));
    return [headerLine, ...dataLines].join('\r\n');
}

// ─── Report Generators ─────────────────────────────────────────────────────

/**
 * Generate a full trade execution report for all subscribers.
 * Used by the advisor to audit all mirrored orders.
 * 
 * @param {Array<Object>} trades - Array of trade execution records
 * @returns {string} CSV string of the trade report
 */
function generateTradeExecutionReport(trades) {
    const headers = [
        'Trade ID',
        'Master Trade ID',
        'Subscriber Name',
        'Subscriber ID',
        'Symbol',
        'Exchange',
        'Instrument',
        'Order Type',
        'Quantity',
        'Order Price',
        'Executed Price',
        'Slippage',
        'Status',
        'Broker Order ID',
        'Queued At',
        'Executed At',
        'Error',
    ];

    const rows = trades.map(t => [
        t.id,
        t.masterTradeId,
        t.subscriberName,
        t.subscriberId,
        t.symbol,
        t.exchange,
        t.instrumentType,
        t.orderType,
        t.quantity,
        t.orderPrice,
        t.executedPrice,
        t.executedPrice ? (t.executedPrice - t.orderPrice).toFixed(2) : 'N/A',
        t.status,
        t.brokerOrderId || 'N/A',
        t.queuedAt,
        t.executedAt || 'Pending',
        t.errorMessage || '',
    ]);

    return generateCSV(headers, rows);
}

/**
 * Generate a daily P&L report for all subscribers.
 * Used by the advisor for end-of-day reconciliation.
 * 
 * @param {Array<Object>} pnlRecords - Array of daily P&L records
 * @returns {string} CSV string of the P&L report
 */
function generateDailyPnLReport(pnlRecords) {
    const headers = [
        'Date',
        'Subscriber Name',
        'Subscriber ID',
        'Realized P&L (₹)',
        'Unrealized P&L (₹)',
        'Total P&L (₹)',
        'Total Trades',
        'Successful Trades',
        'Win Rate (%)',
    ];

    const rows = pnlRecords.map(p => [
        p.tradeDate,
        p.subscriberName,
        p.subscriberId,
        p.realizedPnl,
        p.unrealizedPnl,
        p.totalPnl,
        p.totalTrades,
        p.successfulTrades,
        p.totalTrades > 0 ? ((p.successfulTrades / p.totalTrades) * 100).toFixed(1) : '0.0',
    ]);

    return generateCSV(headers, rows);
}

/**
 * Generate an order status summary report.
 * Shows the complete status of orders across the entire system.
 * 
 * @param {Array<Object>} orders - Array of order status records
 * @returns {string} CSV string
 */
function generateOrderStatusReport(orders) {
    const headers = [
        'Order ID',
        'Symbol',
        'Order Type',
        'Quantity',
        'Price',
        'Total Subscribers',
        'Executed',
        'Failed',
        'Pending',
        'Execution Rate (%)',
        'Timestamp',
    ];

    const rows = orders.map(o => [
        o.orderId,
        o.symbol,
        o.orderType,
        o.quantity,
        o.price,
        o.totalSubscribers,
        o.executed,
        o.failed,
        o.pending,
        o.totalSubscribers > 0
            ? ((o.executed / o.totalSubscribers) * 100).toFixed(1)
            : '0.0',
        o.timestamp,
    ]);

    return generateCSV(headers, rows);
}

/**
 * Generate a subscription & billing report.
 * 
 * @param {Array<Object>} subscriptions - Array of subscription records
 * @returns {string} CSV string
 */
function generateBillingReport(subscriptions) {
    const headers = [
        'Subscriber Name',
        'Subscriber ID',
        'Plan',
        'Amount (₹)',
        'Start Date',
        'End Date',
        'Payment Status',
        'Payment Reference',
        'Auto Renew',
    ];

    const rows = subscriptions.map(s => [
        s.subscriberName,
        s.subscriberId,
        s.planName,
        s.amount,
        s.startDate,
        s.endDate,
        s.paymentStatus,
        s.paymentReference || 'N/A',
        s.autoRenew ? 'Yes' : 'No',
    ]);

    return generateCSV(headers, rows);
}

// ─── File Generation ────────────────────────────────────────────────────────

/**
 * Generate a filename with timestamp for downloads.
 * @param {string} reportType - Type of report
 * @param {string} advisorId - Advisor identifier (optional)
 * @returns {string} Formatted filename
 */
function generateFilename(reportType, advisorId = '') {
    const now = new Date();
    const dateStr = now.toISOString().slice(0, 10).replace(/-/g, '');
    const timeStr = now.toISOString().slice(11, 16).replace(/:/g, '');
    const prefix = advisorId ? `${advisorId}_` : '';
    return `${prefix}${reportType}_${dateStr}_${timeStr}.csv`;
}

// ─── Exports ────────────────────────────────────────────────────────────────

module.exports = {
    escapeCSVField,
    generateCSV,
    generateTradeExecutionReport,
    generateDailyPnLReport,
    generateOrderStatusReport,
    generateBillingReport,
    generateFilename,
};
