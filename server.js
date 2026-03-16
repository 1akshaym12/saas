/**
 * TradeSync SaaS — Main Server
 * Express server serving the admin dashboard and API routes
 */

const express = require('express');
const path = require('path');

// Manual system modules
const manualTiers = require('./manual/config/tiers.json');
const manualDashboard = require('./manual/admin/dashboard');
const manualBilling = require('./manual/billing/subscription');

// Algo system modules
const algoTiers = require('./algo/config/tiers.json');
const algoDashboard = require('./algo/admin/dashboard');
const algoBilling = require('./algo/billing/subscription');

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

// ─── API Routes ─────────────────────────────────────────────────────────────

// Manual system tiers
app.get('/api/manual/tiers', (req, res) => {
    res.json({ success: true, data: manualTiers });
});

// Algo system tiers
app.get('/api/algo/tiers', (req, res) => {
    res.json({ success: true, data: algoTiers });
});

// Manual billing calculation
app.get('/api/manual/billing/:tierId/:seats', (req, res) => {
    try {
        const tierId = parseInt(req.params.tierId);
        const seats = parseInt(req.params.seats);
        const result = manualBilling.calculateInfrastructureBill(tierId, seats);
        res.json({ success: true, data: result });
    } catch (err) {
        res.status(400).json({ success: false, error: err.message });
    }
});

// Algo billing calculation
app.get('/api/algo/billing/:tierId/:strategy/:seats', (req, res) => {
    try {
        const tierId = parseInt(req.params.tierId);
        const strategy = req.params.strategy;
        const seats = parseInt(req.params.seats);
        const hybrid = req.query.hybrid === 'true';
        const result = algoBilling.calculateInfrastructureBill(tierId, strategy, seats, { hybrid });
        res.json({ success: true, data: result });
    } catch (err) {
        res.status(400).json({ success: false, error: err.message });
    }
});

// Algo setup cost calculation
app.get('/api/algo/setup/:strategy', (req, res) => {
    try {
        const strategy = req.params.strategy;
        const hybrid = req.query.hybrid === 'true';
        const extraRules = parseInt(req.query.extraRules) || 0;
        const result = algoBilling.calculateSetupCost(strategy, { hybrid, extraRules });
        res.json({ success: true, data: result });
    } catch (err) {
        res.status(400).json({ success: false, error: err.message });
    }
});

// Dashboard overview (demo data)
app.get('/api/dashboard/:system', async (req, res) => {
    const system = req.params.system;
    const demo = {
        advisor: { id: 'ADM-PRIME', role: 'System Administrator' },
        infrastructure: {
            uptime: "99.98%",
            latency: "< 45ms",
            nodeStatus: "Operational",
            description: `Enterprise-grade ${system === 'manual' ? 'Trade Copying' : 'High-Frequency Algorithmic'} Infrastructure providing sub-second execution across distributed terminal nodes.`
        },
        subscribers: { total: 42, active: 38, expired: 2, pending: 2 },
        seats: {
            capacity: 50,
            occupied: 38,
            available: 12,
            utilizationPct: 76,
            seatPriceMonthly: 4500, // Advisor's charge to their seat
            seatPriceQuarterly: 12000,
            monetizationModel: "Direct-to-Advisor (Razorpay)"
        },
        revenue: {
            currentCycle: 171000,
            totalPlatformRevenue: 1245000,
            settlementType: "Direct Settlement (0% Platform Commission)"
        },
        todayMetrics: {
            tradesPlaced: 12,
            totalMirroredOrders: 336,
            successfulExecutions: 331,
            failedExecutions: 5,
            executionRate: 98.51
        },
        recentTrades: [
            { id: 'TX-80211', symbol: 'NIFTY24MAR23000CE', type: 'BUY', qty: 50, price: 245.50, status: 'executed', time: '10:32:15', slippage: "0.02%" },
            { id: 'TX-80210', symbol: 'BANKNIFTY24MAR49000PE', type: 'SELL', qty: 25, price: 180.75, status: 'executed', time: '11:15:42', slippage: "0.08%" },
            { id: 'TX-80209', symbol: 'NIFTY24MAR23000CE', type: 'SELL', qty: 50, price: 312.00, status: 'executed', time: '13:05:08', slippage: "0.05%" },
            { id: 'TX-80208', symbol: 'RELIANCE24MARFUT', type: 'BUY', qty: 250, price: 2540.00, status: 'partial', time: '13:45:22', slippage: "0.12%" },
            { id: 'TX-80207', symbol: 'BANKNIFTY24MAR49500CE', type: 'BUY', qty: 25, price: 95.30, status: 'executed', time: '14:10:55', slippage: "0.01%" },
        ],
        // Subscriber perspective viewport
        endUserView: {
            currentPnl: 14200.50,
            pnlGrowth: 5.2,
            subscriptionExpires: "2026-05-12",
            plan: "Premium Quarterly",
            advisorFeePaid: 12000
        },
        // Option Chain Data (Showroom Mock)
        optionChain: {
            NIFTY: generateOptionChain(22000, 50),
            BANKNIFTY: generateOptionChain(47000, 100),
            SENSEX: generateOptionChain(72500, 100)
        }
    };
    res.json({ success: true, data: demo });
});

// Helper for mock option chain
function generateOptionChain(spot, step) {
    const chain = [];
    for (let i = -5; i <= 5; i++) {
        const strike = spot + (i * step);
        const ceOi = (1.2 + Math.abs(i) * 0.4 + Math.random() * 0.5).toFixed(1) + "M";
        const peOi = (1.5 + Math.abs(i) * 0.3 + Math.random() * 0.5).toFixed(1) + "M";
        const ceVol = Math.floor(800 - Math.abs(i) * 80 + Math.random() * 100) + "K";
        const peVol = Math.floor(920 - Math.abs(i) * 90 + Math.random() * 100) + "K";
        const ceChange = (Math.random() * -5).toFixed(1) + "%";
        const peChange = (Math.random() * 5).toFixed(1) + "%";

        chain.push({
            strike,
            ce: { ltp: Math.max(0, 150 - i * 15 + Math.random()*5).toFixed(2), change: ceChange, oi: ceOi, vol: ceVol },
            pe: { ltp: Math.max(0, 150 + i * 15 + Math.random()*5).toFixed(2), change: peChange, oi: peOi, vol: peVol }
        });
    }
    return chain;
}

// Order Transmission Endpoint
app.post('/api/transmit', (req, res) => {
    const { symbol, side, qty, type, system } = req.body;
    console.log(`[MIRROR] Transmitting Master ${side} Order: ${qty} units of ${symbol} via ${system} system.`);
    res.json({
        success: true,
        message: "Order transmitted to broker and mirrored across all active nodes.",
        txnId: `MT-${Math.floor(100000 + Math.random() * 900000)}`
    });
});

// Serve main page
app.get('*', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// Start server
app.listen(PORT, () => {
    console.log('');
    console.log('  ╔══════════════════════════════════════════════════╗');
    console.log('  ║                                                  ║');
    console.log('  ║        ⚡ TradeSync SaaS Platform ⚡             ║');
    console.log('  ║                                                  ║');
    console.log(`  ║   🌐 Dashboard: http://localhost:${PORT}            ║`);
    console.log('  ║                                                  ║');
    console.log('  ║   Manual System: /api/manual/tiers               ║');
    console.log('  ║   Algo System:   /api/algo/tiers                 ║');
    console.log('  ║                                                  ║');
    console.log('  ╚══════════════════════════════════════════════════╝');
    console.log('');
});
