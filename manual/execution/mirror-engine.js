/**
 * ============================================================================
 * TradeSync SaaS — Manual System: Mirror Execution Engine
 * ============================================================================
 * 
 * Core engine for the Manual Mirroring System.
 * Takes a manually entered trade by the advisor and instantly pushes it
 * to all linked subscriber accounts for execution.
 * 
 * Flow:
 *   1. Advisor places a manual trade (BUY/SELL) via the admin panel
 *   2. Engine creates a master trade record
 *   3. Engine fetches all active subscribers for this advisor
 *   4. For each subscriber, a mirrored order is queued
 *   5. Orders are dispatched to the broker API for execution
 *   6. Results are tracked and notifications are sent
 * 
 * ============================================================================
 */

const path = require('path');

// ─── Execution Configuration ────────────────────────────────────────────────

const EXECUTION_CONFIG = {
    // Maximum concurrent broker API calls
    maxConcurrency: 10,

    // Retry settings for failed orders
    maxRetries: 3,
    retryDelayMs: 500,

    // Order timeout (ms) — if broker doesn't respond
    orderTimeoutMs: 10000,

    // Slippage threshold — alert if slippage exceeds this (in ₹)
    slippageAlertThreshold: 5.0,

    // Queue processing interval (ms)
    queueProcessIntervalMs: 100,
};

// ─── Master Trade Entry ─────────────────────────────────────────────────────

/**
 * Process a manually entered trade from the advisor.
 * This is the main entry point for the manual mirroring system.
 * 
 * @param {string} advisorId   - Advisor's unique ID
 * @param {Object} tradeParams - Trade parameters from the admin panel
 * @param {string} tradeParams.symbol        - Trading symbol (e.g., "NIFTY24MARFUT")
 * @param {string} tradeParams.exchange      - Exchange (NSE, BSE, MCX)
 * @param {string} tradeParams.instrumentType - Instrument (EQ, FUT, OPT, CE, PE)
 * @param {string} tradeParams.orderType     - BUY or SELL
 * @param {number} tradeParams.quantity      - Quantity to trade
 * @param {number} tradeParams.price         - Limit price (or 0 for market)
 * @param {number} [tradeParams.triggerPrice] - Stop-loss trigger price (optional)
 * @returns {Promise<Object>} Execution result summary
 */
async function processManualTrade(advisorId, tradeParams) {
    console.log(`[MIRROR] ─── New Manual Trade ───`);
    console.log(`[MIRROR] Advisor: ${advisorId}`);
    console.log(`[MIRROR] ${tradeParams.orderType} ${tradeParams.quantity}x ${tradeParams.symbol} @ ₹${tradeParams.price}`);

    // Step 1: Validate trade parameters
    validateTradeParams(tradeParams);

    // Step 2: Create master trade record
    const masterTrade = await createMasterTrade(advisorId, tradeParams);
    console.log(`[MIRROR] Master Trade ID: ${masterTrade.id}`);

    // Step 3: Get all active subscribers
    const subscribers = await getActiveSubscribers(advisorId);
    console.log(`[MIRROR] Active subscribers: ${subscribers.length}`);

    if (subscribers.length === 0) {
        console.log('[MIRROR] No active subscribers. Trade recorded but not mirrored.');
        return {
            masterTradeId: masterTrade.id,
            totalSubscribers: 0,
            queued: 0,
            status: 'no_subscribers',
        };
    }

    // Step 4: Queue mirrored orders for each subscriber
    const mirroredOrders = await queueMirroredOrders(masterTrade, subscribers);
    console.log(`[MIRROR] Queued ${mirroredOrders.length} mirrored orders`);

    // Step 5: Execute all queued orders via broker API
    const results = await executeMirroredOrders(mirroredOrders);

    // Step 6: Compile execution summary
    const summary = compileExecutionSummary(masterTrade, results);
    console.log(`[MIRROR] ─── Execution Complete ───`);
    console.log(`[MIRROR] Success: ${summary.successful}/${summary.total} | Failed: ${summary.failed}`);

    return summary;
}

// ─── Validation ─────────────────────────────────────────────────────────────

/**
 * Validate trade parameters before processing.
 * @param {Object} params - Trade parameters
 * @throws {Error} If validation fails
 */
function validateTradeParams(params) {
    const required = ['symbol', 'exchange', 'instrumentType', 'orderType', 'quantity', 'price'];
    for (const field of required) {
        if (params[field] === undefined || params[field] === null) {
            throw new Error(`Missing required trade parameter: ${field}`);
        }
    }

    if (!['BUY', 'SELL'].includes(params.orderType)) {
        throw new Error(`Invalid order type: ${params.orderType}. Must be BUY or SELL.`);
    }

    if (!['NSE', 'BSE', 'MCX'].includes(params.exchange)) {
        throw new Error(`Invalid exchange: ${params.exchange}. Must be NSE, BSE, or MCX.`);
    }

    if (!['EQ', 'FUT', 'OPT', 'CE', 'PE'].includes(params.instrumentType)) {
        throw new Error(`Invalid instrument type: ${params.instrumentType}.`);
    }

    if (params.quantity <= 0) {
        throw new Error('Quantity must be greater than 0.');
    }

    if (params.price < 0) {
        throw new Error('Price cannot be negative.');
    }
}

// ─── Master Trade Record ────────────────────────────────────────────────────

/**
 * Create a master trade record in the database.
 * @param {string} advisorId
 * @param {Object} tradeParams
 * @returns {Promise<Object>} Created master trade record
 */
async function createMasterTrade(advisorId, tradeParams) {
    // TODO: Insert into 'trades' table
    const masterTrade = {
        id: `MT-${Date.now()}-${Math.random().toString(36).substr(2, 6)}`,
        advisorId,
        symbol: tradeParams.symbol,
        exchange: tradeParams.exchange,
        instrumentType: tradeParams.instrumentType,
        orderType: tradeParams.orderType,
        quantity: tradeParams.quantity,
        price: tradeParams.price,
        triggerPrice: tradeParams.triggerPrice || null,
        source: 'manual',
        status: 'pending',
        createdAt: new Date().toISOString(),
    };

    return masterTrade;
}

// ─── Subscriber Retrieval ───────────────────────────────────────────────────

/**
 * Get all active subscribers for the given advisor.
 * Only returns subscribers with valid, active subscriptions and connected broker accounts.
 * @param {string} advisorId
 * @returns {Promise<Array>} List of active subscriber records
 */
async function getActiveSubscribers(advisorId) {
    // TODO: Query database for active subscribers
    // Filter: is_active = true AND subscription_end > NOW() AND broker_credentials IS NOT NULL
    return [];
}

// ─── Order Queuing ──────────────────────────────────────────────────────────

/**
 * Create mirrored order records for each subscriber.
 * @param {Object} masterTrade - The master trade record
 * @param {Array} subscribers - Active subscriber list
 * @returns {Promise<Array>} Array of mirrored order records
 */
async function queueMirroredOrders(masterTrade, subscribers) {
    const orders = subscribers.map((subscriber, index) => ({
        id: `MO-${masterTrade.id}-${index}`,
        masterTradeId: masterTrade.id,
        subscriberId: subscriber.id,
        advisorId: masterTrade.advisorId,

        // Copied from master trade
        symbol: masterTrade.symbol,
        exchange: masterTrade.exchange,
        instrumentType: masterTrade.instrumentType,
        orderType: masterTrade.orderType,
        quantity: masterTrade.quantity,
        price: masterTrade.price,
        triggerPrice: masterTrade.triggerPrice,

        // Execution tracking
        status: 'queued',
        retryCount: 0,
        queuedAt: new Date().toISOString(),

        // Subscriber's broker info
        brokerName: subscriber.brokerName,
        brokerCredentials: subscriber.brokerCredentialsEncrypted,
    }));

    // TODO: Insert all mirrored orders into database
    return orders;
}

// ─── Order Execution ────────────────────────────────────────────────────────

/**
 * Execute all queued mirrored orders across subscriber broker accounts.
 * Uses concurrency control to avoid overwhelming broker APIs.
 * 
 * @param {Array} orders - Array of mirrored order records
 * @returns {Promise<Array>} Array of execution results
 */
async function executeMirroredOrders(orders) {
    const results = [];

    // Process in batches based on maxConcurrency
    for (let i = 0; i < orders.length; i += EXECUTION_CONFIG.maxConcurrency) {
        const batch = orders.slice(i, i + EXECUTION_CONFIG.maxConcurrency);

        const batchResults = await Promise.allSettled(
            batch.map(order => executeOrderWithRetry(order))
        );

        for (let j = 0; j < batchResults.length; j++) {
            const result = batchResults[j];
            if (result.status === 'fulfilled') {
                results.push(result.value);
            } else {
                results.push({
                    orderId: batch[j].id,
                    subscriberId: batch[j].subscriberId,
                    status: 'failed',
                    error: result.reason?.message || 'Unknown error',
                });
            }
        }
    }

    return results;
}

/**
 * Execute a single mirrored order with retry logic.
 * @param {Object} order - Mirrored order record
 * @returns {Promise<Object>} Execution result
 */
async function executeOrderWithRetry(order) {
    let lastError;

    for (let attempt = 0; attempt <= EXECUTION_CONFIG.maxRetries; attempt++) {
        try {
            // ─── BROKER API CALL ───────────────────────────────
            // This is where the actual broker integration happens.
            // The broker-api.js file handles the specific API calls.
            // ───────────────────────────────────────────────────

            // TODO: Call broker-integration/broker-api.js
            // const brokerApi = require('../broker-integration/broker-api');
            // const result = await brokerApi.placeOrder(order);

            // Placeholder: simulate execution
            const result = {
                orderId: order.id,
                subscriberId: order.subscriberId,
                masterTradeId: order.masterTradeId,
                status: 'executed',
                executedPrice: order.price,
                executedQuantity: order.quantity,
                brokerOrderId: null, // Returned by broker
                executedAt: new Date().toISOString(),
                slippage: 0,
            };

            // Update order status in database
            // TODO: UPDATE mirrored_orders SET status = 'executed' WHERE id = order.id

            return result;

        } catch (err) {
            lastError = err;
            console.warn(`[MIRROR] Retry ${attempt + 1}/${EXECUTION_CONFIG.maxRetries} for order ${order.id}: ${err.message}`);

            if (attempt < EXECUTION_CONFIG.maxRetries) {
                await sleep(EXECUTION_CONFIG.retryDelayMs * (attempt + 1)); // Exponential backoff
            }
        }
    }

    // All retries exhausted
    return {
        orderId: order.id,
        subscriberId: order.subscriberId,
        status: 'failed',
        error: lastError?.message || 'Max retries exceeded',
        retryCount: EXECUTION_CONFIG.maxRetries,
    };
}

// ─── Execution Summary ─────────────────────────────────────────────────────

/**
 * Compile execution results into a summary.
 * @param {Object} masterTrade - Master trade record
 * @param {Array} results - Execution results array
 * @returns {Object} Execution summary
 */
function compileExecutionSummary(masterTrade, results) {
    const successful = results.filter(r => r.status === 'executed').length;
    const failed = results.filter(r => r.status === 'failed').length;
    const pending = results.filter(r => r.status === 'pending').length;

    return {
        masterTradeId: masterTrade.id,
        trade: {
            symbol: masterTrade.symbol,
            orderType: masterTrade.orderType,
            quantity: masterTrade.quantity,
            price: masterTrade.price,
        },
        total: results.length,
        successful,
        failed,
        pending,
        executionRate: results.length > 0
            ? ((successful / results.length) * 100).toFixed(1)
            : '0.0',
        results,
        completedAt: new Date().toISOString(),
    };
}

// ─── Utility ────────────────────────────────────────────────────────────────

function sleep(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
}

// ─── Exports ────────────────────────────────────────────────────────────────

module.exports = {
    EXECUTION_CONFIG,
    processManualTrade,
    validateTradeParams,
    createMasterTrade,
    getActiveSubscribers,
    queueMirroredOrders,
    executeMirroredOrders,
    executeOrderWithRetry,
    compileExecutionSummary,
};
