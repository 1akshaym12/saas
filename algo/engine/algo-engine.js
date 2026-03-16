/**
 * ============================================================================
 * TradeSync SaaS — Algo System: Core Algorithmic Trading Engine
 * ============================================================================
 * 
 * The main engine that runs automated trading strategies.
 * Operates as a "Black-Box" — clients never see the strategy logic.
 * 
 * Flow:
 *   1. Strategy is loaded from the strategies/ folder
 *   2. Engine connects to market data feed
 *   3. On each tick/candle, strategy's evaluate() is called
 *   4. If strategy generates a signal, a trade is created
 *   5. Trade is mirrored across all active subscriber accounts
 *   6. Results are tracked and notifications sent
 * 
 * ============================================================================
 */

// ─── Engine Configuration ───────────────────────────────────────────────────

const ENGINE_CONFIG = {
    // Tick processing
    tickIntervalMs: 1000,
    candleIntervalSeconds: 60, // 1-minute candles by default

    // Execution
    maxConcurrency: 10,
    maxRetries: 3,
    retryDelayMs: 500,
    orderTimeoutMs: 10000,

    // Safety limits
    maxOrdersPerDay: 100,
    maxPositionSize: 5000,
    dailyLossLimitPct: 5.0,

    // Operating hours (IST)
    marketOpenHour: 9,
    marketOpenMinute: 15,
    marketCloseHour: 15,
    marketCloseMinute: 30,
};

// ─── Engine State ───────────────────────────────────────────────────────────

let engineState = {
    isRunning: false,
    startedAt: null,
    strategyId: null,
    strategyType: null,
    advisorId: null,
    todayOrderCount: 0,
    todayPnl: 0,
    activePositions: [],
    lastTickAt: null,
};

// ─── Engine Lifecycle ───────────────────────────────────────────────────────

/**
 * Initialize and start the algo engine with a loaded strategy.
 * @param {string} advisorId - Advisor's unique ID
 * @param {Object} strategy - Strategy module (from strategies/ folder)
 * @param {Object} options - { strategyType, params }
 * @returns {Promise<Object>} Engine start status
 */
async function startEngine(advisorId, strategy, options = {}) {
    if (engineState.isRunning) {
        throw new Error('Engine is already running. Stop it first.');
    }

    // Validate strategy interface
    if (!strategy.evaluate || typeof strategy.evaluate !== 'function') {
        throw new Error('Invalid strategy: must export an evaluate() function.');
    }

    engineState = {
        isRunning: true,
        startedAt: new Date().toISOString(),
        strategyId: strategy.id || 'unknown',
        strategyType: options.strategyType || 'simple',
        advisorId,
        todayOrderCount: 0,
        todayPnl: 0,
        activePositions: [],
        lastTickAt: null,
    };

    console.log(`[ALGO] ─── Engine Started ───`);
    console.log(`[ALGO] Advisor: ${advisorId}`);
    console.log(`[ALGO] Strategy: ${engineState.strategyId} (${engineState.strategyType})`);

    // Start the main loop
    // TODO: startTickLoop(strategy);

    return {
        status: 'running',
        ...engineState,
    };
}

/**
 * Stop the algo engine gracefully.
 * @returns {Object} Engine stop status
 */
function stopEngine() {
    if (!engineState.isRunning) {
        return { status: 'already_stopped' };
    }

    console.log(`[ALGO] ─── Engine Stopping ───`);
    engineState.isRunning = false;

    return {
        status: 'stopped',
        ranFor: engineState.startedAt
            ? `${((Date.now() - new Date(engineState.startedAt).getTime()) / 1000 / 60).toFixed(1)} minutes`
            : 'N/A',
        todayOrderCount: engineState.todayOrderCount,
        todayPnl: engineState.todayPnl,
    };
}

/**
 * Get current engine status.
 * @returns {Object} Current engine state
 */
function getEngineStatus() {
    return { ...engineState };
}

// ─── Strategy Evaluation Loop ───────────────────────────────────────────────

/**
 * Process a single market data tick through the strategy.
 * @param {Object} strategy - Loaded strategy module
 * @param {Object} tickData - Market data tick
 * @returns {Promise<Object|null>} Trade signal or null
 */
async function processTick(strategy, tickData) {
    if (!engineState.isRunning) return null;

    // Safety checks
    if (engineState.todayOrderCount >= ENGINE_CONFIG.maxOrdersPerDay) {
        console.warn('[ALGO] Daily order limit reached. Skipping tick.');
        return null;
    }

    if (!isMarketOpen()) {
        return null;
    }

    engineState.lastTickAt = new Date().toISOString();

    try {
        // Evaluate strategy — this is the BLACK-BOX
        // The strategy's logic is completely hidden from clients
        const signal = await strategy.evaluate(tickData, {
            activePositions: engineState.activePositions,
            todayPnl: engineState.todayPnl,
            todayOrderCount: engineState.todayOrderCount,
        });

        if (signal && signal.action) {
            console.log(`[ALGO] Signal: ${signal.action} ${signal.quantity}x ${signal.symbol} @ ₹${signal.price}`);
            return signal;
        }

        return null;
    } catch (err) {
        console.error(`[ALGO] Strategy evaluation error: ${err.message}`);
        return null;
    }
}

/**
 * Execute a trade signal across all subscriber accounts.
 * @param {Object} signal - Trade signal from strategy
 * @returns {Promise<Object>} Execution result summary
 */
async function executeSignal(signal) {
    // Create master trade record
    const masterTrade = {
        id: `AT-${Date.now()}-${Math.random().toString(36).substr(2, 6)}`,
        advisorId: engineState.advisorId,
        symbol: signal.symbol,
        exchange: signal.exchange || 'NSE',
        instrumentType: signal.instrumentType || 'OPT',
        orderType: signal.action, // BUY or SELL
        quantity: signal.quantity,
        price: signal.price,
        triggerPrice: signal.triggerPrice || null,
        source: 'algo',
        strategyId: engineState.strategyId,
        status: 'pending',
        createdAt: new Date().toISOString(),
    };

    // TODO: Insert master trade into DB
    // TODO: Fetch active subscribers
    // TODO: Queue and execute mirrored orders (reuse mirror logic)
    // TODO: Send notifications

    engineState.todayOrderCount++;

    console.log(`[ALGO] Trade executed: ${masterTrade.id}`);
    return {
        masterTradeId: masterTrade.id,
        signal,
        status: 'executed',
    };
}

// ─── Market Hours Check ────────────────────────────────────────────────────

/**
 * Check if the market is currently open (IST).
 * @returns {boolean}
 */
function isMarketOpen() {
    const now = new Date();
    const istOffset = 5.5 * 60 * 60 * 1000;
    const ist = new Date(now.getTime() + istOffset);
    const hours = ist.getUTCHours();
    const minutes = ist.getUTCMinutes();
    const timeInMinutes = hours * 60 + minutes;

    const marketOpen = ENGINE_CONFIG.marketOpenHour * 60 + ENGINE_CONFIG.marketOpenMinute;
    const marketClose = ENGINE_CONFIG.marketCloseHour * 60 + ENGINE_CONFIG.marketCloseMinute;

    return timeInMinutes >= marketOpen && timeInMinutes <= marketClose;
}

// ─── Exports ────────────────────────────────────────────────────────────────

module.exports = {
    ENGINE_CONFIG,
    startEngine,
    stopEngine,
    getEngineStatus,
    processTick,
    executeSignal,
    isMarketOpen,
};
