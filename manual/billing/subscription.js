/**
 * ============================================================================
 * TradeSync SaaS — Manual System: Subscription & Billing Management
 * ============================================================================
 * 
 * Handles all billing logic for the Manual Mirroring System.
 * 
 * Key Principles:
 *   - 100% of subscription revenue goes directly to the advisor's bank
 *   - Zero commission model — we only charge infrastructure fees
 *   - Advisor has full autonomy over client pricing
 *   - Billing follows tier-based minimums (strict or flexible)
 * 
 * ============================================================================
 */

const path = require('path');
const tierConfig = require(path.resolve(__dirname, '../config/tiers.json'));

// ─── Infrastructure Billing (What advisor pays us) ─────────────────────────

/**
 * Calculate the advisor's monthly infrastructure bill.
 * Based on tier configuration and occupied seats.
 * 
 * @param {number} tierId - Advisor's current tier
 * @param {number} occupiedSeats - Number of active subscribers
 * @returns {Object} Billing breakdown
 */
function calculateInfrastructureBill(tierId, occupiedSeats) {
    const tier = tierConfig.tiers.find(t => t.tierId === tierId);
    if (!tier) throw new Error(`Invalid tier ID: ${tierId}`);

    let billableSeats;
    let billingNote;

    if (tier.billingRule === 'strict_fixed') {
        // Pay for full capacity regardless of occupancy
        billableSeats = tier.minimumBillableSeats;
        billingNote = `Strict fixed: paying for ${tier.minimumBillableSeats} seats (${occupiedSeats} occupied)`;
    } else {
        // Flexible: pay minimum or actuals, whichever is higher
        billableSeats = Math.max(tier.minimumBillableSeats, occupiedSeats);
        if (occupiedSeats > tier.minimumBillableSeats) {
            billingNote = `Flexible: paying for ${occupiedSeats} actual seats (above ${tier.minimumBillableSeats} minimum)`;
        } else {
            billingNote = `Flexible: paying minimum of ${tier.minimumBillableSeats} seats (${occupiedSeats} occupied)`;
        }
    }

    const monthlyCharge = billableSeats * tier.perHeadCharge;

    return {
        tierName: tier.name,
        tierId: tier.tierId,
        billingRule: tier.billingRule,
        perHeadCharge: tier.perHeadCharge,
        occupiedSeats,
        minimumBillableSeats: tier.minimumBillableSeats,
        billableSeats,
        monthlyCharge,
        currency: tierConfig.currency,
        billingNote,
        setupCost: tierConfig.setupCost,
        setupCostPaid: true, // TODO: Check from DB
    };
}

/**
 * Get tier upgrade recommendations based on current usage.
 * @param {number} currentTierId
 * @param {number} occupiedSeats
 * @returns {Object|null} Recommended tier or null
 */
function getTierUpgradeRecommendation(currentTierId, occupiedSeats) {
    const currentTier = tierConfig.tiers.find(t => t.tierId === currentTierId);
    if (!currentTier) return null;

    // Check if near capacity
    if (currentTier.maxSeats && occupiedSeats >= currentTier.maxSeats * 0.85) {
        const nextTier = tierConfig.tiers.find(t => t.tierId === currentTierId + 1);
        if (nextTier) {
            return {
                recommended: true,
                currentTier: currentTier.name,
                nextTier: nextTier.name,
                reason: `You are at ${occupiedSeats}/${currentTier.maxSeats} seats (${((occupiedSeats / currentTier.maxSeats) * 100).toFixed(0)}% full)`,
                currentMonthly: calculateInfrastructureBill(currentTierId, occupiedSeats).monthlyCharge,
                nextTierMonthly: nextTier.guaranteedMinimumMonthlyPayment,
                savings: `₹${nextTier.perHeadCharge}/head vs ₹${currentTier.perHeadCharge}/head`,
            };
        }
    }

    return null;
}

// ─── Client Subscription Management (What clients pay the advisor) ─────────

/**
 * Create a new client subscription.
 * Payment goes 100% to the advisor's bank account.
 * 
 * @param {Object} params
 * @param {string} params.advisorId
 * @param {string} params.subscriberId
 * @param {string} params.planName
 * @param {number} params.amount - Set by the advisor
 * @param {number} params.durationDays
 * @returns {Promise<Object>} Created subscription
 */
async function createSubscription(params) {
    const startDate = new Date();
    const endDate = new Date(startDate.getTime() + params.durationDays * 24 * 60 * 60 * 1000);

    const subscription = {
        id: `SUB-${Date.now()}-${Math.random().toString(36).substr(2, 6)}`,
        advisorId: params.advisorId,
        subscriberId: params.subscriberId,
        planName: params.planName,
        amount: params.amount,
        currency: 'INR',
        startDate: startDate.toISOString(),
        endDate: endDate.toISOString(),
        paymentStatus: 'pending',
        autoRenew: false,
        createdAt: new Date().toISOString(),
    };

    // TODO: Insert into subscriptions table
    console.log(`[BILLING] Subscription created: ${subscription.id} — ₹${params.amount} (${params.planName})`);
    return subscription;
}

/**
 * Check and return expiring subscriptions (within N days).
 * @param {string} advisorId
 * @param {number} withinDays - Alert window in days
 * @returns {Promise<Array>} Expiring subscriber list
 */
async function getExpiringSubscriptions(advisorId, withinDays = 7) {
    // TODO: Query database
    return [];
}

/**
 * Process a subscription renewal.
 * @param {string} subscriptionId
 * @param {Object} paymentDetails
 * @returns {Promise<Object>} Renewed subscription
 */
async function renewSubscription(subscriptionId, paymentDetails) {
    // TODO: Extend subscription end_date, update payment status
    return {
        subscriptionId,
        renewed: true,
        newEndDate: null,
        paymentStatus: 'paid',
    };
}

// ─── Exports ────────────────────────────────────────────────────────────────

module.exports = {
    calculateInfrastructureBill,
    getTierUpgradeRecommendation,
    createSubscription,
    getExpiringSubscriptions,
    renewSubscription,
};
