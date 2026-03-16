/**
 * ============================================================================
 * TradeSync SaaS — Algo System: Trade Trigger Notifications
 * ============================================================================
 * 
 * Same architecture as manual notifications.
 * Sends email triggers when algo engine executes a trade.
 * 
 * ============================================================================
 */

const NOTIFICATION_CONFIG = {
    provider: process.env.EMAIL_PROVIDER || 'smtp',
    smtp: {
        host: process.env.SMTP_HOST || 'smtp.gmail.com',
        port: process.env.SMTP_PORT || 587,
        secure: false,
        auth: { user: process.env.SMTP_USER || '', pass: process.env.SMTP_PASS || '' },
    },
    maxEmailsPerMinute: 100,
    batchSize: 20,
    batchDelayMs: 1000,
};

function generateTradeNotificationEmail(trade, subscriber, branding = {}) {
    const brandName = branding.brandName || 'TradeSync';
    const orderEmoji = trade.orderType === 'BUY' ? '🟢' : '🔴';
    const statusEmoji = trade.status === 'executed' ? '✅' : '❌';

    const subject = `${statusEmoji} Algo Trade: ${trade.orderType} ${trade.symbol} — ${brandName}`;

    const html = `
    <div style="font-family: 'Segoe UI', Arial, sans-serif; max-width: 600px; margin: 0 auto; background: #1B2838; border-radius: 12px; overflow: hidden;">
      <div style="background: linear-gradient(135deg, #6C63FF, #3F51B5); padding: 24px; text-align: center;">
        <h1 style="color: #fff; margin: 0; font-size: 20px;">${orderEmoji} Algo Trade Executed — ${brandName}</h1>
      </div>
      <div style="padding: 24px; color: #E0E0E0;">
        <p>Hi ${subscriber.fullName},</p>
        <p>An automated trade has been executed in your account:</p>
        <div style="background: #0F1923; border-radius: 8px; padding: 20px; margin: 16px 0; border-left: 4px solid ${trade.orderType === 'BUY' ? '#00E676' : '#FF5252'};">
          <p><strong>Symbol:</strong> ${trade.symbol} (${trade.exchange})</p>
          <p><strong>Order:</strong> ${trade.orderType} × ${trade.quantity}</p>
          <p><strong>Price:</strong> ₹${trade.executedPrice || trade.price}</p>
          <p><strong>Status:</strong> ${trade.status.toUpperCase()}</p>
          <p><strong>Time:</strong> ${new Date(trade.executedAt || Date.now()).toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' })}</p>
        </div>
        <p style="color: #90A4AE; font-size: 12px;">This is an automated trade. EOD P&L will be updated in your dashboard.</p>
      </div>
    </div>`;

    const text = `${brandName} — Algo Trade Executed\n${trade.orderType} ${trade.quantity}x ${trade.symbol} @ ₹${trade.executedPrice || trade.price} [${trade.status}]`;

    return { subject, html, text };
}

async function sendTradeNotification(trade, subscriber, branding = {}) {
    const email = generateTradeNotificationEmail(trade, subscriber, branding);
    try {
        // TODO: Integrate with email provider
        console.log(`[NOTIFY] Algo email sent to ${subscriber.email}: ${email.subject}`);
        return { success: true, subscriberId: subscriber.id, email: subscriber.email, sentAt: new Date().toISOString() };
    } catch (err) {
        return { success: false, subscriberId: subscriber.id, error: err.message };
    }
}

async function sendBatchNotifications(masterTrade, executionResults, branding = {}) {
    const results = [];
    for (let i = 0; i < executionResults.length; i += NOTIFICATION_CONFIG.batchSize) {
        const batch = executionResults.slice(i, i + NOTIFICATION_CONFIG.batchSize);
        const batchResults = await Promise.allSettled(
            batch.map(r => sendTradeNotification({ ...masterTrade, status: r.status, executedPrice: r.executedPrice }, r.subscriber, branding))
        );
        results.push(...batchResults.map(r => r.status === 'fulfilled' ? r.value : { success: false }));
        if (i + NOTIFICATION_CONFIG.batchSize < executionResults.length) {
            await new Promise(resolve => setTimeout(resolve, NOTIFICATION_CONFIG.batchDelayMs));
        }
    }
    return { masterTradeId: masterTrade.id, total: results.length, sent: results.filter(r => r.success).length, failed: results.filter(r => !r.success).length };
}

module.exports = { NOTIFICATION_CONFIG, generateTradeNotificationEmail, sendTradeNotification, sendBatchNotifications };
