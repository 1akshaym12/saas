/**
 * ============================================================================
 * TradeSync SaaS — Algo System: Simple Strategy Template
 * ============================================================================
 * 
 * Setup Cost: ₹65,000 (one-time)
 * 
 * Tier Pricing:
 *   Tier 1 (20 seats):  ₹1,200/head → ₹24,000/mo
 *   Tier 2 (50 seats):  ₹1,000/head → ₹50,000/mo
 *   Tier 3 (75 seats):  ₹800/head   → ₹55,200/mo min
 *   Tier 4 (100+seats): ₹650/head   → ₹58,500/mo min
 * 
 * Description:
 *   A basic automated strategy with single-condition entry and exit.
 *   Suitable for straightforward trend-following or breakout systems.
 * 
 * ============================================================================
 */

const STRATEGY_META = {
    id: 'simple_strategy',
    type: 'simple',
    name: 'Simple Strategy',
    version: '1.0.0',
    setupCost: 65000,
    description: 'Single-condition entry/exit algorithm',
};

// ─── Default Parameters (Advisor customizes these) ─────────────────────────

const DEFAULT_PARAMS = {
    symbol: 'NIFTY',
    exchange: 'NSE',
    instrumentType: 'OPT',
    lotSize: 50,
    maxLots: 1,
    entryCondition: 'breakout',  // e.g., breakout, crossover, threshold
    exitCondition: 'target_sl',
    targetPoints: 50,
    stoplossPoints: 25,
    trailingStoploss: false,
    timeBasedExit: true,
    exitBeforeMinutes: 5, // Exit 5 minutes before market close
};

// ─── Strategy Logic (BLACK-BOX — never exposed to clients) ─────────────────

/**
 * Evaluate market data and generate a trade signal.
 * This function is called by the algo engine on each tick/candle.
 * 
 * @param {Object} tickData - Current market data
 * @param {Object} context - Engine context { activePositions, todayPnl, todayOrderCount }
 * @param {Object} params - Strategy parameters (customized by advisor)
 * @returns {Object|null} Trade signal or null (no action)
 */
async function evaluate(tickData, context, params = DEFAULT_PARAMS) {
    // TODO: Implement actual strategy logic based on advisor's requirements
    // This is a TEMPLATE — real logic goes here during deployment

    const signal = null;

    // Example structure of a returned signal:
    // {
    //   action: 'BUY' or 'SELL',
    //   symbol: 'NIFTY24MAR23000CE',
    //   exchange: 'NSE',
    //   instrumentType: 'CE',
    //   quantity: 50,
    //   price: 150.00,
    //   triggerPrice: null,
    //   reason: 'breakout_above_resistance', // Internal only, never shown to client
    // }

    return signal;
}

/**
 * Called when the engine starts. Initialize strategy state.
 * @param {Object} params - Strategy parameters
 */
function onInit(params = DEFAULT_PARAMS) {
    console.log(`[STRATEGY] ${STRATEGY_META.name} initialized`);
    console.log(`[STRATEGY] Symbol: ${params.symbol}, Lots: ${params.maxLots}`);
}

/**
 * Called at end-of-day. Clean up and report.
 * @param {Object} context - Engine context with day's data
 */
function onDayEnd(context) {
    console.log(`[STRATEGY] Day-end cleanup`);
    console.log(`[STRATEGY] Orders: ${context.todayOrderCount}, P&L: ₹${context.todayPnl}`);
}

// ─── Exports ────────────────────────────────────────────────────────────────

module.exports = {
    ...STRATEGY_META,
    DEFAULT_PARAMS,
    evaluate,
    onInit,
    onDayEnd,
};
