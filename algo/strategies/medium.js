/**
 * ============================================================================
 * TradeSync SaaS — Algo System: Medium Strategy Template
 * ============================================================================
 * 
 * Setup Cost: ₹85,000 (one-time)
 * 
 * Tier Pricing:
 *   Tier 1 (20 seats):  ₹1,400/head → ₹28,000/mo
 *   Tier 2 (50 seats):  ₹1,150/head → ₹57,500/mo
 *   Tier 3 (75 seats):  ₹950/head   → ₹65,550/mo min
 *   Tier 4 (100+seats): ₹800/head   → ₹72,000/mo min
 * 
 * Description:
 *   Multi-condition strategy with intermediate complexity.
 *   Supports multiple indicators, dynamic stop-loss adjustments,
 *   and conditional scaling.
 * 
 * ============================================================================
 */

const STRATEGY_META = {
    id: 'medium_strategy',
    type: 'medium',
    name: 'Medium Strategy',
    version: '1.0.0',
    setupCost: 85000,
    description: 'Multi-condition algorithm with dynamic risk management',
};

// ─── Default Parameters ────────────────────────────────────────────────────

const DEFAULT_PARAMS = {
    symbol: 'NIFTY',
    exchange: 'NSE',
    instrumentType: 'OPT',
    lotSize: 50,
    maxLots: 2,

    // Entry conditions (multiple)
    entryConditions: {
        primary: 'trend_confirmation',
        secondary: 'volume_filter',
        tertiary: 'vix_threshold',
    },

    // Exit conditions
    exitConditions: {
        targetPoints: 75,
        stoplossPoints: 35,
        trailingStoploss: true,
        trailTriggerPoints: 30,
        trailDistancePoints: 15,
        timeBasedExit: true,
        exitBeforeMinutes: 10,
    },

    // Risk management
    riskManagement: {
        maxDailyLoss: 5000,
        maxOpenPositions: 2,
        positionSizeMethod: 'fixed',
        reEntryAllowed: true,
        maxReEntries: 2,
        cooldownMinutes: 5,
    },

    // Indicators (configured per advisor's strategy)
    indicators: {
        ema_fast: 9,
        ema_slow: 21,
        rsi_period: 14,
        rsi_overbought: 70,
        rsi_oversold: 30,
        atr_period: 14,
        vwap_enabled: true,
    },
};

// ─── Strategy Logic (BLACK-BOX) ────────────────────────────────────────────

async function evaluate(tickData, context, params = DEFAULT_PARAMS) {
    // TODO: Implement medium-complexity strategy logic
    // - Check primary condition (trend)
    // - Validate secondary condition (volume)
    // - Confirm tertiary condition (VIX)
    // - Apply dynamic SL/trailing SL
    // - Manage position scaling

    const signal = null;
    return signal;
}

function onInit(params = DEFAULT_PARAMS) {
    console.log(`[STRATEGY] ${STRATEGY_META.name} initialized`);
    console.log(`[STRATEGY] Indicators: EMA(${params.indicators.ema_fast}/${params.indicators.ema_slow}), RSI(${params.indicators.rsi_period})`);
}

function onDayEnd(context) {
    console.log(`[STRATEGY] Day-end cleanup — Medium Strategy`);
}

module.exports = {
    ...STRATEGY_META,
    DEFAULT_PARAMS,
    evaluate,
    onInit,
    onDayEnd,
};
