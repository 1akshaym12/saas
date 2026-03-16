/**
 * ============================================================================
 * TradeSync SaaS — Algo System: Subscription & Billing Management
 * ============================================================================
 * 
 * Billing for the Algorithmic Trading System.
 * Pricing varies by BOTH tier AND strategy type (simple/medium/complex).
 * 
 * Key Differences from Manual:
 *   - Per-head charges depend on strategy complexity
 *   - Setup costs vary by strategy type
 *   - Add-on billing for hybrid mode and extra rules
 * 
 * ============================================================================
 */

const path = require('path');
const tierConfig = require(path.resolve(__dirname, '../config/tiers.json'));

// ─── Infrastructure Billing ────────────────────────────────────────────────

/**
 * Calculate the advisor's monthly infrastructure bill.
 * Unlike manual, this requires strategy type to determine per-head pricing.
 * 
 * @param {number} tierId
 * @param {string} strategyType - 'simple' | 'medium' | 'complex'
 * @param {number} occupiedSeats
 * @param {Object} addOns - { hybrid: boolean, extraRules: number }
 * @returns {Object} Billing breakdown
 */
function calculateInfrastructureBill(tierId, strategyType, occupiedSeats, addOns = {}) {
    const tier = tierConfig.tiers.find(t => t.tierId === tierId);
    if (!tier) throw new Error(`Invalid tier ID: ${tierId}`);

    const strategyPricing = tier.strategies[strategyType];
    if (!strategyPricing) throw new Error(`No pricing for strategy: ${strategyType}`);

    // Calculate billable seats
    let billableSeats;
    if (tier.billingRule === 'strict_fixed') {
        billableSeats = tier.minimumBillableSeats;
    } else {
        billableSeats = Math.max(tier.minimumBillableSeats, occupiedSeats);
    }

    // Base monthly charge
    let monthlyCharge = billableSeats * strategyPricing.perHeadCharge;

    // Hybrid add-on (+₹50/head)
    let hybridCharge = 0;
    if (addOns.hybrid) {
        hybridCharge = billableSeats * tierConfig.addOns.hybrid.perHeadAdditional;
        monthlyCharge += hybridCharge;
    }

    return {
        tierName: tier.name,
        tierId: tier.tierId,
        strategyType,
        billingRule: tier.billingRule,
        perHeadCharge: strategyPricing.perHeadCharge,
        occupiedSeats,
        billableSeats,
        baseMonthlyCharge: billableSeats * strategyPricing.perHeadCharge,
        hybridAddOn: addOns.hybrid ? { perHead: tierConfig.addOns.hybrid.perHeadAdditional, total: hybridCharge } : null,
        totalMonthlyCharge: monthlyCharge,
        guaranteedMinimum: strategyPricing.guaranteedMinimumMonthlyPayment,
        currency: tierConfig.currency,
    };
}

/**
 * Calculate one-time setup cost.
 * @param {string} strategyType
 * @param {Object} addOns - { hybrid: boolean, extraRules: number }
 * @returns {Object} Setup cost breakdown
 */
function calculateSetupCost(strategyType, addOns = {}) {
    const setupCosts = tierConfig.setupCosts;
    const baseSetup = setupCosts[strategyType];
    if (!baseSetup) throw new Error(`Unknown strategy type: ${strategyType}`);

    let totalSetup = baseSetup.cost;
    const breakdown = [{ item: `${baseSetup.label} Setup`, cost: baseSetup.cost }];

    // Hybrid add-on (+₹10,000)
    if (addOns.hybrid) {
        const hybridSetup = tierConfig.addOns.hybrid.setupCostAdditional;
        totalSetup += hybridSetup;
        breakdown.push({ item: 'Hybrid Model Add-on', cost: hybridSetup });
    }

    // Extra rules (65% OFF base fee)
    if (addOns.extraRules && addOns.extraRules > 0) {
        const discount = tierConfig.addOns.extraRule.setupDiscount;
        const extraRuleCost = baseSetup.cost * (1 - discount);
        const totalExtraRules = extraRuleCost * addOns.extraRules;
        totalSetup += totalExtraRules;
        breakdown.push({
            item: `Extra Rule(s) × ${addOns.extraRules} (65% OFF)`,
            originalCost: baseSetup.cost * addOns.extraRules,
            discountedCost: totalExtraRules,
            savings: baseSetup.cost * addOns.extraRules - totalExtraRules,
        });
    }

    return { strategyType, breakdown, totalSetupCost: totalSetup, currency: tierConfig.currency };
}

// ─── Client Subscription Management ────────────────────────────────────────

async function createSubscription(params) {
    const startDate = new Date();
    const endDate = new Date(startDate.getTime() + params.durationDays * 24 * 60 * 60 * 1000);

    return {
        id: `SUB-ALGO-${Date.now()}-${Math.random().toString(36).substr(2, 6)}`,
        advisorId: params.advisorId,
        subscriberId: params.subscriberId,
        planName: params.planName,
        amount: params.amount,
        currency: 'INR',
        startDate: startDate.toISOString(),
        endDate: endDate.toISOString(),
        paymentStatus: 'pending',
        autoRenew: false,
    };
}

async function getExpiringSubscriptions(advisorId, withinDays = 7) {
    return []; // TODO: Query DB
}

async function renewSubscription(subscriptionId, paymentDetails) {
    return { subscriptionId, renewed: true, newEndDate: null, paymentStatus: 'paid' };
}

module.exports = {
    calculateInfrastructureBill,
    calculateSetupCost,
    createSubscription,
    getExpiringSubscriptions,
    renewSubscription,
};
