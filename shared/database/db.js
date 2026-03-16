/**
 * ============================================================================
 * TradeSync SaaS — Database Models & Connection
 * ============================================================================
 * 
 * Shared database module used by both Manual and Algo systems.
 * Defines all core data models:
 *   - Advisors (Master Admins)
 *   - Subscribers (Clients)
 *   - Trades & Orders
 *   - Subscriptions & Billing
 *   - Broker Credentials (encrypted)
 * 
 * ============================================================================
 */

// ─── Database Configuration ────────────────────────────────────────────────

const DB_CONFIG = {
    host: process.env.DB_HOST || 'localhost',
    port: process.env.DB_PORT || 5432,
    database: process.env.DB_NAME || 'tradesync',
    user: process.env.DB_USER || 'tradesync_admin',
    password: process.env.DB_PASSWORD || '',
    ssl: process.env.DB_SSL === 'true',
    pool: {
        min: 2,
        max: 20,
        idleTimeoutMs: 30000,
    },
};

// ─── Schema Definitions ────────────────────────────────────────────────────

/**
 * Advisor (Master Admin) — The trading advisor who owns the system
 */
const AdvisorSchema = {
    tableName: 'advisors',
    columns: {
        id: { type: 'UUID', primaryKey: true, default: 'gen_random_uuid()' },
        email: { type: 'VARCHAR(255)', unique: true, notNull: true },
        password_hash: { type: 'VARCHAR(255)', notNull: true },
        password_salt: { type: 'VARCHAR(255)', notNull: true },
        full_name: { type: 'VARCHAR(255)', notNull: true },
        phone: { type: 'VARCHAR(20)' },
        sebi_registration_no: { type: 'VARCHAR(50)' },

        // White-label branding
        brand_name: { type: 'VARCHAR(255)' },
        custom_domain: { type: 'VARCHAR(255)' },
        logo_url: { type: 'VARCHAR(500)' },

        // System type
        system_type: { type: "ENUM('manual', 'algo', 'hybrid')", notNull: true },

        // Tier & billing
        tier_id: { type: 'INTEGER', notNull: true },
        setup_fee_paid: { type: 'BOOLEAN', default: false },

        // Metadata
        is_active: { type: 'BOOLEAN', default: true },
        created_at: { type: 'TIMESTAMP', default: 'NOW()' },
        updated_at: { type: 'TIMESTAMP', default: 'NOW()' },
    },
};

/**
 * Subscriber (Client) — End-user who subscribes to the advisor's service
 */
const SubscriberSchema = {
    tableName: 'subscribers',
    columns: {
        id: { type: 'UUID', primaryKey: true, default: 'gen_random_uuid()' },
        advisor_id: { type: 'UUID', references: 'advisors(id)', notNull: true },
        email: { type: 'VARCHAR(255)', notNull: true },
        password_hash: { type: 'VARCHAR(255)', notNull: true },
        password_salt: { type: 'VARCHAR(255)', notNull: true },
        full_name: { type: 'VARCHAR(255)', notNull: true },
        phone: { type: 'VARCHAR(20)' },

        // Broker credentials (encrypted — minimum access)
        broker_credentials_encrypted: { type: 'TEXT' },
        broker_name: { type: 'VARCHAR(100)' },

        // Subscription
        subscription_start: { type: 'TIMESTAMP', notNull: true },
        subscription_end: { type: 'TIMESTAMP', notNull: true },
        is_active: { type: 'BOOLEAN', default: true },
        seat_number: { type: 'INTEGER' },

        // Metadata
        created_at: { type: 'TIMESTAMP', default: 'NOW()' },
        updated_at: { type: 'TIMESTAMP', default: 'NOW()' },
    },
};

/**
 * Trade — A single trade placed by the advisor (master trade)
 */
const TradeSchema = {
    tableName: 'trades',
    columns: {
        id: { type: 'UUID', primaryKey: true, default: 'gen_random_uuid()' },
        advisor_id: { type: 'UUID', references: 'advisors(id)', notNull: true },

        // Trade details
        symbol: { type: 'VARCHAR(50)', notNull: true },
        exchange: { type: "ENUM('NSE', 'BSE', 'MCX')", notNull: true },
        instrument_type: { type: "ENUM('EQ', 'FUT', 'OPT', 'CE', 'PE')", notNull: true },
        order_type: { type: "ENUM('BUY', 'SELL')", notNull: true },
        quantity: { type: 'INTEGER', notNull: true },
        price: { type: 'DECIMAL(12,2)', notNull: true },
        trigger_price: { type: 'DECIMAL(12,2)' },

        // Execution
        status: { type: "ENUM('pending', 'executed', 'partial', 'failed', 'cancelled')", default: "'pending'" },
        executed_price: { type: 'DECIMAL(12,2)' },
        executed_at: { type: 'TIMESTAMP' },

        // Source
        source: { type: "ENUM('manual', 'algo')", notNull: true },
        strategy_id: { type: 'VARCHAR(100)' }, // For algo trades only

        // Metadata
        created_at: { type: 'TIMESTAMP', default: 'NOW()' },
    },
};

/**
 * MirroredOrder — A trade mirror-executed in a subscriber's account
 */
const MirroredOrderSchema = {
    tableName: 'mirrored_orders',
    columns: {
        id: { type: 'UUID', primaryKey: true, default: 'gen_random_uuid()' },
        master_trade_id: { type: 'UUID', references: 'trades(id)', notNull: true },
        subscriber_id: { type: 'UUID', references: 'subscribers(id)', notNull: true },
        advisor_id: { type: 'UUID', references: 'advisors(id)', notNull: true },

        // Execution details
        status: { type: "ENUM('pending', 'queued', 'executed', 'partial', 'failed', 'rejected')", default: "'pending'" },
        executed_quantity: { type: 'INTEGER' },
        executed_price: { type: 'DECIMAL(12,2)' },
        broker_order_id: { type: 'VARCHAR(100)' },

        // Error handling
        error_message: { type: 'TEXT' },
        retry_count: { type: 'INTEGER', default: 0 },

        // Metadata
        queued_at: { type: 'TIMESTAMP', default: 'NOW()' },
        executed_at: { type: 'TIMESTAMP' },
    },
};

/**
 * DailyPnL — End-of-day P&L record for each subscriber
 */
const DailyPnLSchema = {
    tableName: 'daily_pnl',
    columns: {
        id: { type: 'UUID', primaryKey: true, default: 'gen_random_uuid()' },
        subscriber_id: { type: 'UUID', references: 'subscribers(id)', notNull: true },
        advisor_id: { type: 'UUID', references: 'advisors(id)', notNull: true },

        trade_date: { type: 'DATE', notNull: true },
        realized_pnl: { type: 'DECIMAL(14,2)', default: 0 },
        unrealized_pnl: { type: 'DECIMAL(14,2)', default: 0 },
        total_pnl: { type: 'DECIMAL(14,2)', default: 0 },
        total_trades: { type: 'INTEGER', default: 0 },
        successful_trades: { type: 'INTEGER', default: 0 },

        // Metadata
        generated_at: { type: 'TIMESTAMP', default: 'NOW()' },
    },
    indexes: [
        { columns: ['subscriber_id', 'trade_date'], unique: true },
    ],
};

/**
 * Subscription — Billing & payment records
 */
const SubscriptionSchema = {
    tableName: 'subscriptions',
    columns: {
        id: { type: 'UUID', primaryKey: true, default: 'gen_random_uuid()' },
        advisor_id: { type: 'UUID', references: 'advisors(id)', notNull: true },
        subscriber_id: { type: 'UUID', references: 'subscribers(id)', notNull: true },

        // Plan details
        plan_name: { type: 'VARCHAR(100)', notNull: true },
        amount: { type: 'DECIMAL(10,2)', notNull: true },
        currency: { type: 'VARCHAR(3)', default: "'INR'" },

        // Duration
        start_date: { type: 'TIMESTAMP', notNull: true },
        end_date: { type: 'TIMESTAMP', notNull: true },

        // Payment (100% direct-to-advisor)
        payment_status: { type: "ENUM('pending', 'paid', 'failed', 'refunded')", default: "'pending'" },
        payment_reference: { type: 'VARCHAR(255)' },
        payment_method: { type: 'VARCHAR(50)' },

        // Auto-renewal
        auto_renew: { type: 'BOOLEAN', default: false },

        // Metadata
        created_at: { type: 'TIMESTAMP', default: 'NOW()' },
    },
};

// ─── Database Connection (Placeholder) ─────────────────────────────────────

let dbPool = null;

/**
 * Initialize database connection pool.
 * @returns {Promise<Object>} Database connection pool
 */
async function initializeDatabase() {
    // TODO: Initialize with your ORM/driver of choice (e.g., pg, knex, prisma)
    console.log('[DB] Initializing database connection...');
    console.log(`[DB] Host: ${DB_CONFIG.host}:${DB_CONFIG.port}`);
    console.log(`[DB] Database: ${DB_CONFIG.database}`);

    // Placeholder — replace with actual pool initialization
    dbPool = {
        connected: true,
        config: DB_CONFIG,
    };

    return dbPool;
}

/**
 * Get the active database connection pool.
 * @returns {Object} Database pool instance
 */
function getPool() {
    if (!dbPool) throw new Error('[DB] Database not initialized. Call initializeDatabase() first.');
    return dbPool;
}

/**
 * Close the database connection pool gracefully.
 */
async function closeDatabase() {
    if (dbPool) {
        console.log('[DB] Closing database connection...');
        dbPool = null;
    }
}

// ─── Exports ────────────────────────────────────────────────────────────────

module.exports = {
    DB_CONFIG,
    schemas: {
        AdvisorSchema,
        SubscriberSchema,
        TradeSchema,
        MirroredOrderSchema,
        DailyPnLSchema,
        SubscriptionSchema,
    },
    initializeDatabase,
    getPool,
    closeDatabase,
};
