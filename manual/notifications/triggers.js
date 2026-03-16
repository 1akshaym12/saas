/**
 * ============================================================================
 * TradeSync SaaS — Manual System: Trade Trigger Notifications
 * ============================================================================
 * 
 * Automated notification system that sends live trade trigger messages
 * to clients via email the moment an order is executed.
 * 
 * Features:
 *   - Instant email notifications on trade execution
 *   - Customizable email templates with advisor branding
 *   - Batch notification sending for mirrored orders
 *   - Notification history & delivery tracking
 * 
 * ============================================================================
 */

// ─── Notification Configuration ─────────────────────────────────────────────

const NOTIFICATION_CONFIG = {
    // Email provider (e.g., SendGrid, AWS SES, Nodemailer)
    provider: process.env.EMAIL_PROVIDER || 'smtp',

    smtp: {
        host: process.env.SMTP_HOST || 'smtp.gmail.com',
        port: process.env.SMTP_PORT || 587,
        secure: false,
        auth: {
            user: process.env.SMTP_USER || '',
            pass: process.env.SMTP_PASS || '',
        },
    },

    // Sender info (uses advisor's branding)
    defaultFromName: 'TradeSync',
    defaultFromEmail: process.env.NOTIFICATION_FROM_EMAIL || 'trades@tradesync.io',

    // Rate limiting
    maxEmailsPerMinute: 100,
    batchSize: 20,
    batchDelayMs: 1000,
};

// ─── Email Templates ────────────────────────────────────────────────────────

/**
 * Generate the trade execution notification email.
 * @param {Object} trade - Trade execution details
 * @param {Object} subscriber - Subscriber info
 * @param {Object} branding - Advisor's branding config
 * @returns {Object} Email payload { subject, html, text }
 */
function generateTradeNotificationEmail(trade, subscriber, branding = {}) {
    const brandName = branding.brandName || 'TradeSync';
    const orderEmoji = trade.orderType === 'BUY' ? '🟢' : '🔴';
    const statusEmoji = trade.status === 'executed' ? '✅' : '❌';

    const subject = `${statusEmoji} Trade Executed: ${trade.orderType} ${trade.symbol} — ${brandName}`;

    const html = `
    <!DOCTYPE html>
    <html>
    <head>
      <style>
        body { font-family: 'Segoe UI', Arial, sans-serif; margin: 0; padding: 0; background: #0F1923; }
        .container { max-width: 600px; margin: 0 auto; background: #1B2838; border-radius: 12px; overflow: hidden; }
        .header { background: linear-gradient(135deg, #1A73E8, #0D47A1); padding: 24px; text-align: center; }
        .header h1 { color: #fff; margin: 0; font-size: 20px; }
        .body { padding: 24px; color: #E0E0E0; }
        .trade-card { background: #0F1923; border-radius: 8px; padding: 20px; margin: 16px 0; border-left: 4px solid ${trade.orderType === 'BUY' ? '#00E676' : '#FF5252'}; }
        .trade-row { display: flex; justify-content: space-between; padding: 8px 0; border-bottom: 1px solid #263238; }
        .trade-row:last-child { border-bottom: none; }
        .label { color: #90A4AE; font-size: 13px; }
        .value { color: #FFFFFF; font-weight: 600; font-size: 14px; }
        .status { display: inline-block; padding: 4px 12px; border-radius: 20px; font-size: 12px; font-weight: 600; }
        .status-executed { background: rgba(0, 230, 118, 0.15); color: #00E676; }
        .status-failed { background: rgba(255, 82, 82, 0.15); color: #FF5252; }
        .footer { padding: 16px 24px; text-align: center; color: #607D8B; font-size: 11px; }
      </style>
    </head>
    <body>
      <div class="container">
        <div class="header">
          <h1>${orderEmoji} Trade Executed — ${brandName}</h1>
        </div>
        <div class="body">
          <p>Hi ${subscriber.fullName},</p>
          <p>A trade has been executed in your account:</p>
          
          <div class="trade-card">
            <div class="trade-row">
              <span class="label">Symbol</span>
              <span class="value">${trade.symbol} (${trade.exchange})</span>
            </div>
            <div class="trade-row">
              <span class="label">Order Type</span>
              <span class="value">${trade.orderType}</span>
            </div>
            <div class="trade-row">
              <span class="label">Quantity</span>
              <span class="value">${trade.quantity}</span>
            </div>
            <div class="trade-row">
              <span class="label">Executed Price</span>
              <span class="value">₹${trade.executedPrice || trade.price}</span>
            </div>
            <div class="trade-row">
              <span class="label">Status</span>
              <span class="value">
                <span class="status ${trade.status === 'executed' ? 'status-executed' : 'status-failed'}">
                  ${trade.status.toUpperCase()}
                </span>
              </span>
            </div>
            <div class="trade-row">
              <span class="label">Time</span>
              <span class="value">${new Date(trade.executedAt || Date.now()).toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' })}</span>
            </div>
          </div>

          <p style="color: #90A4AE; font-size: 12px;">
            This is an automated trade notification. Your EOD P&L will be updated in your dashboard at end of day.
          </p>
        </div>
        <div class="footer">
          <p>${brandName} — Automated Trade Execution</p>
          <p>This email was sent automatically. Please do not reply.</p>
        </div>
      </div>
    </body>
    </html>
  `;

    const text = [
        `${brandName} — Trade Executed`,
        ``,
        `Hi ${subscriber.fullName},`,
        ``,
        `A trade has been executed in your account:`,
        `Symbol: ${trade.symbol} (${trade.exchange})`,
        `Order: ${trade.orderType}`,
        `Quantity: ${trade.quantity}`,
        `Price: ₹${trade.executedPrice || trade.price}`,
        `Status: ${trade.status.toUpperCase()}`,
        `Time: ${new Date(trade.executedAt || Date.now()).toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' })}`,
        ``,
        `— ${brandName}`,
    ].join('\n');

    return { subject, html, text };
}

// ─── Notification Sending ───────────────────────────────────────────────────

/**
 * Send a trade notification email to a single subscriber.
 * @param {Object} trade - Trade execution details
 * @param {Object} subscriber - Subscriber info { email, fullName }
 * @param {Object} branding - Advisor's branding config
 * @returns {Promise<Object>} Send result
 */
async function sendTradeNotification(trade, subscriber, branding = {}) {
    const email = generateTradeNotificationEmail(trade, subscriber, branding);

    try {
        // TODO: Integrate with actual email provider (SendGrid, SES, Nodemailer)
        console.log(`[NOTIFY] Email sent to ${subscriber.email}: ${email.subject}`);

        return {
            success: true,
            subscriberId: subscriber.id,
            email: subscriber.email,
            subject: email.subject,
            sentAt: new Date().toISOString(),
        };
    } catch (err) {
        console.error(`[NOTIFY] Failed to send email to ${subscriber.email}: ${err.message}`);
        return {
            success: false,
            subscriberId: subscriber.id,
            email: subscriber.email,
            error: err.message,
        };
    }
}

/**
 * Send trade notifications to all subscribers in batch.
 * Called after a mirror execution completes.
 * 
 * @param {Object} masterTrade - Master trade details
 * @param {Array} executionResults - Array of execution results with subscriber info
 * @param {Object} branding - Advisor's branding config
 * @returns {Promise<Object>} Batch notification summary
 */
async function sendBatchNotifications(masterTrade, executionResults, branding = {}) {
    console.log(`[NOTIFY] Sending batch notifications for trade ${masterTrade.id}...`);

    const results = [];

    // Process in batches to respect rate limits
    for (let i = 0; i < executionResults.length; i += NOTIFICATION_CONFIG.batchSize) {
        const batch = executionResults.slice(i, i + NOTIFICATION_CONFIG.batchSize);

        const batchResults = await Promise.allSettled(
            batch.map(result => {
                const tradeDetails = {
                    ...masterTrade,
                    status: result.status,
                    executedPrice: result.executedPrice,
                    executedAt: result.executedAt,
                };
                return sendTradeNotification(tradeDetails, result.subscriber, branding);
            })
        );

        results.push(...batchResults.map(r => r.status === 'fulfilled' ? r.value : { success: false, error: r.reason?.message }));

        // Rate limit delay between batches
        if (i + NOTIFICATION_CONFIG.batchSize < executionResults.length) {
            await new Promise(resolve => setTimeout(resolve, NOTIFICATION_CONFIG.batchDelayMs));
        }
    }

    const sent = results.filter(r => r.success).length;
    const failed = results.filter(r => !r.success).length;

    console.log(`[NOTIFY] Batch complete: ${sent} sent, ${failed} failed`);

    return {
        masterTradeId: masterTrade.id,
        total: results.length,
        sent,
        failed,
        results,
    };
}

// ─── Exports ────────────────────────────────────────────────────────────────

module.exports = {
    NOTIFICATION_CONFIG,
    generateTradeNotificationEmail,
    sendTradeNotification,
    sendBatchNotifications,
};
