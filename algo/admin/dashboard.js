/**
 * ============================================================================
 * TradeSync SaaS — Algo System: Master Admin Panel
 * ============================================================================
 * 
 * Centralized dashboard for algo-system advisors.
 * Same architecture as manual admin, but adds:
 *   - Algo engine start/stop controls
 *   - Strategy performance monitoring
 *   - Strategy parameter management
 *   - Hybrid mode toggle (if add-on purchased)
 * 
 * ============================================================================
 */

const path = require('path');
const tierConfig = require(path.resolve(__dirname, '../config/tiers.json'));
const algoEngine = require('../engine/algo-engine');

// ─── Dashboard ──────────────────────────────────────────────────────────────

async function getDashboardOverview(advisorId, db) {
    const engineStatus = algoEngine.getEngineStatus();

    return {
        advisor: { id: advisorId, systemType: 'algo' },

        engine: {
            isRunning: engineStatus.isRunning,
            strategyId: engineStatus.strategyId,
            strategyType: engineStatus.strategyType,
            startedAt: engineStatus.startedAt,
            todayOrderCount: engineStatus.todayOrderCount,
            todayPnl: engineStatus.todayPnl,
            lastTickAt: engineStatus.lastTickAt,
        },

        subscribers: { total: 0, active: 0, expired: 0, pending: 0 },
        seats: { capacity: 0, occupied: 0, available: 0, utilizationPct: 0 },
        revenue: { currentMonthBilling: 0, totalRevenue: 0 },
        todayMetrics: {
            algoSignals: 0,
            tradesPlaced: 0,
            totalMirroredOrders: 0,
            successfulExecutions: 0,
            failedExecutions: 0,
            executionRate: 0,
        },
        recentActivity: [],
    };
}

// ─── Engine Controls ────────────────────────────────────────────────────────

async function startAlgoEngine(advisorId, strategyType, params = {}) {
    const strategies = {
        simple: require('../strategies/simple'),
        medium: require('../strategies/medium'),
        complex: require('../strategies/complex'),
    };

    const strategy = strategies[strategyType];
    if (!strategy) throw new Error(`Unknown strategy type: ${strategyType}`);

    return algoEngine.startEngine(advisorId, strategy, { strategyType, params });
}

function stopAlgoEngine() {
    return algoEngine.stopEngine();
}

function getAlgoEngineStatus() {
    return algoEngine.getEngineStatus();
}

// ─── Subscriber Management (same contract as manual) ────────────────────────

async function getSubscribers(advisorId, options = {}) {
    const { page = 1, limit = 20, status = 'all', search = '' } = options;
    return { subscribers: [], pagination: { page, limit, total: 0, totalPages: 0 } };
}

async function addSubscriber(advisorId, subscriberData) {
    const currentTier = await getAdvisorTier(advisorId);
    const occupiedSeats = await getOccupiedSeatCount(advisorId);
    if (currentTier.maxSeats && occupiedSeats >= currentTier.maxSeats) {
        throw new Error(`Seat limit reached (${occupiedSeats}/${currentTier.maxSeats}).`);
    }
    return { id: null, advisorId, ...subscriberData, seatNumber: occupiedSeats + 1 };
}

async function suspendSubscriber(advisorId, subscriberId) {
    return { subscriberId, status: 'suspended', updatedAt: new Date().toISOString() };
}

async function removeSubscriber(advisorId, subscriberId) {
    return true;
}

// ─── Tier & Billing ─────────────────────────────────────────────────────────

async function getAdvisorTier(advisorId) {
    const tierId = 1; // TODO: Fetch from DB
    return tierConfig.tiers.find(t => t.tierId === tierId) || tierConfig.tiers[0];
}

async function getOccupiedSeatCount(advisorId) {
    return 0; // TODO: COUNT from DB
}

async function calculateMonthlyBilling(advisorId, strategyType = 'simple') {
    const tier = await getAdvisorTier(advisorId);
    const occupiedSeats = await getOccupiedSeatCount(advisorId);
    const strategyPricing = tier.strategies[strategyType];

    if (!strategyPricing) throw new Error(`No pricing for strategy: ${strategyType}`);

    let billableSeats;
    if (tier.billingRule === 'strict_fixed') {
        billableSeats = tier.minimumBillableSeats;
    } else {
        billableSeats = Math.max(tier.minimumBillableSeats, occupiedSeats);
    }

    return {
        tierName: tier.name,
        strategyType,
        perHeadCharge: strategyPricing.perHeadCharge,
        occupiedSeats,
        billableSeats,
        monthlyCharge: billableSeats * strategyPricing.perHeadCharge,
        guaranteedMinimum: strategyPricing.guaranteedMinimumMonthlyPayment,
    };
}

// ─── Exports ────────────────────────────────────────────────────────────────

module.exports = {
    getDashboardOverview,
    startAlgoEngine,
    stopAlgoEngine,
    getAlgoEngineStatus,
    getSubscribers,
    addSubscriber,
    suspendSubscriber,
    removeSubscriber,
    getAdvisorTier,
    getOccupiedSeatCount,
    calculateMonthlyBilling,
};
