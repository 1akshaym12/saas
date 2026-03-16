/**
 * ============================================================================
 * TradeSync SaaS — Algo System: Client Portal
 * ============================================================================
 * 
 * Same architecture as manual client portal.
 * Clients see ONLY executed trades and EOD P&L.
 * They NEVER see strategy logic (Black-Box / Blind Execution).
 * 
 * ============================================================================
 */

// ─── Subscription ───────────────────────────────────────────────────────────

async function getSubscriptionStatus(subscriberId) {
    return {
        subscriberId,
        plan: { name: null, amount: 0, currency: 'INR' },
        status: 'active',
        startDate: null,
        endDate: null,
        daysRemaining: 0,
        autoRenew: false,
        renewal: { isRequired: false, renewalDeadline: null, message: '' },
        seatInfo: { seatNumber: null, totalSeats: null, seatsRemaining: null },
    };
}

async function requestRenewal(subscriberId, options = {}) {
    return {
        subscriberId,
        renewalStatus: 'pending',
        paymentUrl: null,
        message: 'Renewal request submitted. Complete payment to secure your seat.',
    };
}

// ─── EOD P&L (Strictly end-of-day, no live feed) ───────────────────────────

async function getEODPnL(subscriberId, options = {}) {
    const { startDate, endDate, limit = 30 } = options;
    return {
        subscriberId,
        period: { from: startDate || null, to: endDate || null },
        summary: {
            totalPnl: 0, totalTradingDays: 0, profitableDays: 0, lossDays: 0,
            winRate: 0, bestDay: { date: null, pnl: 0 },
            worstDay: { date: null, pnl: 0 }, averageDailyPnl: 0,
        },
        dailyPnL: [],
        disclaimer: 'P&L figures are updated at end-of-day (EOD) only. Strategy details are protected.',
    };
}

// ─── Trade History (Blind Execution — no strategy details) ─────────────────

async function getTradeHistory(subscriberId, options = {}) {
    const { page = 1, limit = 50, date = null } = options;
    return {
        trades: [],
        pagination: { page, limit, total: 0, totalPages: 0 },
        note: 'Trade history shows executed orders only. Strategy logic is fully protected.',
    };
}

// ─── Profile ────────────────────────────────────────────────────────────────

async function getProfile(subscriberId) {
    return {
        subscriberId, fullName: null, email: null, phone: null,
        broker: { name: null, isConnected: false, lastSyncAt: null },
        subscription: { plan: null, status: null, endDate: null },
    };
}

async function updateProfile(subscriberId, updates) {
    const allowedFields = ['fullName', 'phone'];
    const filtered = {};
    for (const f of allowedFields) if (updates[f] !== undefined) filtered[f] = updates[f];
    return { subscriberId, ...filtered, updatedAt: new Date().toISOString() };
}

// ─── Exports ────────────────────────────────────────────────────────────────

module.exports = {
    getSubscriptionStatus,
    requestRenewal,
    getEODPnL,
    getTradeHistory,
    getProfile,
    updateProfile,
};
