/**
 * ============================================================================
 * TradeSync SaaS — White-Label Branding & Domain Management
 * ============================================================================
 * 
 * Shared module for custom branding capabilities.
 * Handles:
 *   - Custom domain configuration (e.g., saarthakoi.com)
 *   - Brand theming (logo, colors, fonts)
 *   - White-label website generation
 *   - Dynamic pricing display
 * 
 * ============================================================================
 */

// ─── Default Theme ──────────────────────────────────────────────────────────

const DEFAULT_THEME = {
    primaryColor: '#1A73E8',
    secondaryColor: '#0D47A1',
    accentColor: '#00C853',
    backgroundColor: '#0F1923',
    surfaceColor: '#1B2838',
    textPrimary: '#FFFFFF',
    textSecondary: '#B0BEC5',
    errorColor: '#FF5252',
    successColor: '#00E676',
    warningColor: '#FFD740',
    fontFamily: "'Inter', 'Segoe UI', sans-serif",
    borderRadius: '8px',
};

// ─── Brand Configuration ────────────────────────────────────────────────────

/**
 * Create a brand configuration for an advisor's white-label site.
 * @param {Object} options - Branding options
 * @returns {Object} Complete brand configuration
 */
function createBrandConfig(options = {}) {
    return {
        // Identity
        brandName: options.brandName || 'TradeSync',
        tagline: options.tagline || 'Professional Trade Execution',
        logoUrl: options.logoUrl || null,
        faviconUrl: options.faviconUrl || null,

        // Domain
        customDomain: options.customDomain || null,
        subdomain: options.subdomain || null, // e.g., advisor-name.tradesync.io

        // Theme customization
        theme: {
            ...DEFAULT_THEME,
            ...(options.theme || {}),
        },

        // Contact & social
        contactEmail: options.contactEmail || null,
        contactPhone: options.contactPhone || null,
        socialLinks: {
            telegram: options.telegram || null,
            twitter: options.twitter || null,
            youtube: options.youtube || null,
            instagram: options.instagram || null,
        },

        // Legal
        termsUrl: options.termsUrl || null,
        privacyUrl: options.privacyUrl || null,
        disclaimerText: options.disclaimerText ||
            'Trading in securities/commodities market involves risk. Past performance is not indicative of future results.',

        // Features toggles
        features: {
            showLiveChat: options.showLiveChat ?? true,
            showTestimonials: options.showTestimonials ?? true,
            showPerformanceChart: options.showPerformanceChart ?? false,
            showSubscriptionPricing: options.showSubscriptionPricing ?? true,
        },
    };
}

// ─── Domain Management ──────────────────────────────────────────────────────

/**
 * Validate a custom domain format.
 * @param {string} domain - Domain to validate
 * @returns {boolean} True if valid domain format
 */
function validateDomain(domain) {
    const domainRegex = /^(?:[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?\.)+[a-zA-Z]{2,}$/;
    return domainRegex.test(domain);
}

/**
 * Generate DNS configuration instructions for custom domain setup.
 * @param {string} domain - Custom domain
 * @param {string} advisorId - Advisor's unique ID
 * @returns {Object} DNS configuration details
 */
function getDnsConfiguration(domain, advisorId) {
    return {
        domain: domain,
        records: [
            {
                type: 'CNAME',
                name: domain,
                value: `${advisorId}.proxy.tradesync.io`,
                ttl: 3600,
            },
            {
                type: 'TXT',
                name: domain,
                value: `tradesync-verify=${advisorId}`,
                ttl: 3600,
            },
        ],
        sslStatus: 'pending', // Auto-provisioned via Let's Encrypt
        instructions: [
            `1. Log in to your domain registrar (GoDaddy, Namecheap, etc.)`,
            `2. Add the CNAME record pointing to ${advisorId}.proxy.tradesync.io`,
            `3. Add the TXT record for domain verification`,
            `4. Wait 24-48 hours for DNS propagation`,
            `5. SSL certificate will be auto-provisioned once DNS is verified`,
        ],
    };
}

// ─── Pricing Display ────────────────────────────────────────────────────────

/**
 * Generate pricing display configuration for the advisor's subscriber-facing page.
 * Advisors can set their own pricing (100% direct-to-bank).
 * @param {Object} options - Pricing options set by advisor
 * @returns {Object} Pricing display configuration
 */
function createPricingDisplay(options = {}) {
    return {
        currency: options.currency || 'INR',
        currencySymbol: options.currencySymbol || '₹',
        plans: options.plans || [
            {
                name: 'Monthly',
                price: options.monthlyPrice || 5000,
                duration: '1 month',
                features: options.monthlyFeatures || [
                    'Mirror all live trades',
                    'End-of-day P&L dashboard',
                    'Email trade notifications',
                ],
                isPopular: false,
            },
            {
                name: 'Quarterly',
                price: options.quarterlyPrice || 12000,
                duration: '3 months',
                features: options.quarterlyFeatures || [
                    'Everything in Monthly',
                    '20% savings',
                    'Priority support',
                ],
                isPopular: true,
            },
        ],
        showSeatsRemaining: options.showSeatsRemaining ?? true,
        dynamicPricingEnabled: options.dynamicPricingEnabled ?? true,
        maxSeatsMessage: options.maxSeatsMessage || 'Limited seats available. Price may increase as seats fill up.',
    };
}

// ─── Template Generation ────────────────────────────────────────────────────

/**
 * Generate the landing page HTML template with the advisor's brand configuration.
 * @param {Object} brandConfig - The advisor's brand config
 * @param {Object} pricing - The pricing display config
 * @returns {string} HTML template string
 */
function generateLandingPageTemplate(brandConfig, pricing) {
    // TODO: Implement full template engine (EJS, Handlebars, etc.)
    return `
    <!DOCTYPE html>
    <html lang="en">
    <head>
      <meta charset="UTF-8">
      <meta name="viewport" content="width=device-width, initial-scale=1.0">
      <title>${brandConfig.brandName} — ${brandConfig.tagline}</title>
      <meta name="description" content="${brandConfig.tagline}. Professional automated trade execution.">
      <style>
        :root {
          --primary: ${brandConfig.theme.primaryColor};
          --secondary: ${brandConfig.theme.secondaryColor};
          --accent: ${brandConfig.theme.accentColor};
          --bg: ${brandConfig.theme.backgroundColor};
          --surface: ${brandConfig.theme.surfaceColor};
          --text-primary: ${brandConfig.theme.textPrimary};
          --text-secondary: ${brandConfig.theme.textSecondary};
          --font: ${brandConfig.theme.fontFamily};
          --radius: ${brandConfig.theme.borderRadius};
        }
        /* Template CSS — to be expanded */
      </style>
    </head>
    <body>
      <header>
        <h1>${brandConfig.brandName}</h1>
        <p>${brandConfig.tagline}</p>
      </header>
      <!-- Template body to be filled by the template engine -->
      <footer>
        <p>${brandConfig.disclaimerText}</p>
      </footer>
    </body>
    </html>
  `;
}

// ─── Exports ────────────────────────────────────────────────────────────────

module.exports = {
    DEFAULT_THEME,
    createBrandConfig,
    validateDomain,
    getDnsConfiguration,
    createPricingDisplay,
    generateLandingPageTemplate,
};
