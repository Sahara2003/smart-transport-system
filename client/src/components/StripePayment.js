// client/src/components/StripePayment.js
import React, { useState } from 'react';
import {
  Elements,
  CardElement,
  useStripe,
  useElements,
} from '@stripe/react-stripe-js';
import { loadStripe } from '@stripe/stripe-js';
import { CreditCard, Lock } from 'lucide-react';
import API from '../services/api';

const publishableKey = process.env.REACT_APP_STRIPE_PUBLISHABLE_KEY || '';
const isKeyConfigured =
  publishableKey.startsWith('pk_') && !publishableKey.includes('...');
const stripePromise = isKeyConfigured ? loadStripe(publishableKey) : null;

const CheckoutForm = ({ ticketId, amount, onSuccess, onCancel }) => {
  const stripe = useStripe();
  const elements = useElements();
  const [error, setError] = useState(null);
  const [processing, setProcessing] = useState(false);

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError(null);
    setProcessing(true);

    if (!stripe || !elements) {
      setError('Stripe is not initialized');
      setProcessing(false);
      return;
    }

    const cardElement = elements.getElement(CardElement);
    if (!cardElement) {
      setError('Card details are required');
      setProcessing(false);
      return;
    }

    try {
      const { data } = await API.post('/payments/create-intent', { ticketId });
      if (!data?.clientSecret) {
        throw new Error('Failed to initialize Stripe payment intent');
      }

      const result = await stripe.confirmCardPayment(data.clientSecret, {
        payment_method: { card: cardElement },
      });

      if (result.error) {
        throw new Error(result.error.message || 'Card payment failed');
      }

      if (result.paymentIntent?.status === 'succeeded') {
        if (onSuccess) await onSuccess(result.paymentIntent);
      } else {
        throw new Error(
          `Payment status: ${result.paymentIntent?.status || 'incomplete'}`
        );
      }
    } catch (err) {
      const msg =
        err.response?.data?.message || err.message || 'Payment failed';
      setError(msg);
    } finally {
      setProcessing(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="p-4 border border-gray-200 dark:border-gray-600 rounded-lg bg-white">
        <CardElement
          options={{
            style: {
              base: {
                fontSize: '16px',
                color: '#1e293b',
                '::placeholder': { color: '#94a3b8' },
              },
              invalid: { color: '#dc2626' },
            },
          }}
        />
      </div>

      {error && (
        <div className="p-3 bg-red-50 dark:bg-red-900/20 text-red-600 dark:text-red-400 rounded-lg text-sm">
          ❌ {error}
        </div>
      )}

      <div className="flex gap-3">
        <button
          type="button"
          onClick={onCancel}
          disabled={processing}
          className="flex-1 px-4 py-2 border border-gray-200 dark:border-gray-600 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors"
        >
          Cancel
        </button>
        <button
          type="submit"
          disabled={!stripe || processing}
          className="flex-1 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
        >
          {processing ? (
            <>
              <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
              Processing...
            </>
          ) : (
            <>
              <CreditCard className="w-4 h-4" />
              Pay Rs. {amount || 0}
            </>
          )}
        </button>
      </div>
    </form>
  );
};

const StripePayment = ({ ticketId, amount, onSuccess, onCancel }) => {
  return (
    <div className="bg-white dark:bg-gray-800 rounded-xl shadow-lg border border-gray-200 dark:border-gray-700 p-6 max-w-md w-full mx-auto">
      <div className="flex items-center gap-3 mb-6">
        <div className="p-2 bg-blue-100 dark:bg-blue-900/30 rounded-lg">
          <CreditCard className="w-6 h-6 text-blue-600 dark:text-blue-400" />
        </div>
        <div>
          <h3 className="text-lg font-semibold text-gray-800 dark:text-white">
            Secure Card Payment
          </h3>
          <p className="text-sm text-gray-500 dark:text-gray-400">
            Powered by Stripe (Test Mode)
          </p>
        </div>
      </div>

      <div className="mb-6 p-4 bg-gray-50 dark:bg-gray-700/50 rounded-lg">
        <div className="flex items-center justify-between">
          <span className="text-gray-600 dark:text-gray-300">Total Fare:</span>
          <span className="text-xl font-bold text-gray-800 dark:text-white">
            Rs. {amount || '0.00'}
          </span>
        </div>
      </div>

      {!isKeyConfigured ? (
        <div className="space-y-4">
          <div className="p-3 bg-yellow-50 text-yellow-800 border border-yellow-200 rounded-lg text-sm">
            ⚠️ Stripe publishable key is not configured. Add{' '}
            <code>REACT_APP_STRIPE_PUBLISHABLE_KEY=pk_test_...</code> to{' '}
            <code>client/.env</code> to enable card payments.
          </div>
          <button
            type="button"
            onClick={onCancel}
            className="w-full px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50"
          >
            Close & Release Seat
          </button>
        </div>
      ) : (
        <Elements stripe={stripePromise}>
          <CheckoutForm
            ticketId={ticketId}
            amount={amount}
            onSuccess={onSuccess}
            onCancel={onCancel}
          />
        </Elements>
      )}

      <div className="mt-4 flex items-center justify-center gap-2 text-xs text-gray-500 dark:text-gray-400">
        <Lock className="w-3 h-3" />
        <span>Your payment is processed securely by Stripe</span>
      </div>
    </div>
  );
};

export default StripePayment;
