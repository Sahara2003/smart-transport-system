const Stripe = require('stripe');

function getStripeClient() {
  const key = process.env.STRIPE_SECRET_KEY || '';
  if (!key || !key.startsWith('sk_')) {
    throw new Error(
      'Stripe secret key is not configured. Set a valid STRIPE_SECRET_KEY (sk_test_...) in server/.env.'
    );
  }
  return Stripe(key);
}

class StripeService {
  // Create payment intent
  static async createPaymentIntent(amount, currency = 'lkr', metadata = {}) {
    const stripe = getStripeClient();
    const paymentIntent = await stripe.paymentIntents.create({
      amount: Math.round(Number(amount) * 100), // Convert to minor currency unit
      currency: String(currency || 'lkr').toLowerCase(),
      metadata,
      payment_method_types: ['card'],
    });
    return paymentIntent;
  }

  // Retrieve & verify payment intent
  static async confirmPayment(paymentIntentId) {
    const stripe = getStripeClient();
    const paymentIntent = await stripe.paymentIntents.retrieve(paymentIntentId);
    return paymentIntent;
  }

  // Create customer
  static async createCustomer(email, name) {
    const stripe = getStripeClient();
    return stripe.customers.create({ email, name });
  }

  // Create invoice
  static async createInvoice(customerId, items, dueDays = 15) {
    const stripe = getStripeClient();
    const invoice = await stripe.invoices.create({
      customer: customerId,
      auto_advance: true,
      collection_method: 'send_invoice',
      days_until_due: dueDays,
    });

    for (const item of items) {
      await stripe.invoiceItems.create({
        customer: customerId,
        amount: Math.round(item.amount * 100),
        currency: 'lkr',
        description: item.description,
        invoice: invoice.id,
      });
    }

    return stripe.invoices.sendInvoice(invoice.id);
  }

  // Webhook verification
  static verifyWebhook(body, signature, webhookSecret) {
    const stripe = getStripeClient();
    if (!webhookSecret) {
      throw new Error('STRIPE_WEBHOOK_SECRET is not configured');
    }
    return stripe.webhooks.constructEvent(body, signature, webhookSecret);
  }
}

module.exports = StripeService;
