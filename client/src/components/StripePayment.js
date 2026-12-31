import React, { useState, useRef } from 'react';
import {
  Elements,
  CardNumberElement,
  CardExpiryElement,
  CardCvcElement,
  useStripe,
  useElements,
} from '@stripe/react-stripe-js';
import { loadStripe } from '@stripe/stripe-js';
import { CreditCard, Lock } from 'lucide-react';
import API from '../services/api';

const publishableKey =
  (process.env.REACT_APP_STRIPE_PUBLISHABLE_KEY || '').trim();

const isKeyConfigured =
  publishableKey.startsWith('pk_') &&
  publishableKey.length >= 24 &&
  !/YOUR_|placeholder|your_|\.\.\.|</i.test(publishableKey);

const stripePromise = isKeyConfigured
  ? loadStripe(publishableKey)
  : null;

const elementOptions = {
  style: {
    base: {
      fontSize: '16px',
      color: '#172033',
      fontFamily: 'Arial, sans-serif',
      iconColor: '#2563eb',
      '::placeholder': {
        color: '#94a3b8',
      },
    },
    invalid: {
      color: '#dc2626',
    },
  },
};

const CheckoutForm = ({ ticketId, amount, onSuccess, onCancel }) => {
  const stripe = useStripe();
  const elements = useElements();

  const [error, setError] = useState('');
  const [processing, setProcessing] = useState(false);
  const submittingRef = useRef(false);

  const reportPaymentFailure = (intentId, message) => {
    if (!ticketId) return;
    API.post('/bookings/payment-failed', {
      ticketId,
      paymentIntentId: intentId || undefined,
      reason: message,
    }).catch(() => {});
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (submittingRef.current) return;
    setError('');

    if (!stripe || !elements) {
      setError('Stripe is not ready. Please try again.');
      return;
    }

    const cardNumber = elements.getElement(CardNumberElement);

    if (!cardNumber) {
      setError('Please enter your card details.');
      return;
    }

    submittingRef.current = true;
    setProcessing(true);

    let activeIntentId = null;
    let stripeSucceeded = false;

    try {
      const { data } = await API.post('/payments/create-intent', {
        ticketId,
      });

      if (!data?.clientSecret) {
        throw new Error('Unable to initialize payment.');
      }

      activeIntentId = data.paymentIntentId || null;

      const result = await stripe.confirmCardPayment(
        data.clientSecret,
        {
          payment_method: {
            card: cardNumber,
          },
        }
      );

      if (result.error) {
        throw new Error(result.error.message || 'Payment failed.');
      }

      if (result.paymentIntent?.status === 'succeeded') {
        stripeSucceeded = true;
        if (onSuccess) {
          await onSuccess(result.paymentIntent);
        }
      } else {
        throw new Error(
          `Payment status: ${result.paymentIntent?.status || 'incomplete'}`
        );
      }
    } catch (err) {
      const msg =
        err.response?.data?.message ||
        err.message ||
        'Payment failed. Please try again.';
      setError(msg);
      // Report failure exactly once, only when Stripe payment itself did not succeed
      if (!stripeSucceeded) {
        reportPaymentFailure(activeIntentId, msg);
      }
    } finally {
      submittingRef.current = false;
      setProcessing(false);
    }
  };

  return (
    <form className="stripe-checkout-form" onSubmit={handleSubmit}>
      <div className="stripe-card-section">
        <label className="stripe-field-label">
          <CreditCard size={17} />
          Card details
        </label>

        <div className="stripe-input-group">
          <label>Card Number</label>
          <div className="stripe-card-input">
            <CardNumberElement
              options={{
                ...elementOptions,
                showIcon: true,
                placeholder: '1234 1234 1234 1234',
              }}
            />
          </div>
        </div>

        <div className="stripe-card-row">
          <div className="stripe-input-group">
            <label>Expiry Date</label>
            <div className="stripe-card-input">
              <CardExpiryElement options={elementOptions} />
            </div>
          </div>

          <div className="stripe-input-group">
            <label>Security Code (CVC)</label>
            <div className="stripe-card-input">
              <CardCvcElement options={elementOptions} />
            </div>
          </div>
        </div>

        <div className="stripe-card-hint">
          Your card information is securely handled by Stripe.
        </div>
      </div>

      {error && (
        <div className="stripe-payment-error">
          <strong>Payment error</strong>
          <p>{error}</p>
        </div>
      )}

      <div className="stripe-payment-actions">
        <button
          type="button"
          className="stripe-cancel-button"
          onClick={onCancel}
          disabled={processing}
        >
          Cancel
        </button>

        <button
          type="submit"
          className="stripe-pay-button"
          disabled={!stripe || processing}
        >
          {processing ? 'Processing...' : (
            <>
              <Lock size={16} />
              Pay Rs. {Number(amount || 0).toLocaleString('en-LK')}
            </>
          )}
        </button>
      </div>
    </form>
  );
};

const StripePayment = ({ ticketId, amount, bookingDetails, onSuccess, onCancel }) => (
  <div className="stripe-payment-panel">
    <div className="stripe-payment-header">
      <div className="stripe-payment-icon">
        <CreditCard size={25} />
      </div>
      <div>
        <h3>Secure Card Payment</h3>
        <p>Powered by Stripe (Test Mode)</p>
      </div>
    </div>

    {bookingDetails && (
      <div className="stripe-booking-summary">
        {bookingDetails.ticketNumber && (
          <div className="stripe-summary-row">
            <span>Ticket No</span>
            <strong>{bookingDetails.ticketNumber}</strong>
          </div>
        )}
        {bookingDetails.passengerName && (
          <div className="stripe-summary-row">
            <span>Passenger</span>
            <strong>{bookingDetails.passengerName}</strong>
          </div>
        )}
        {bookingDetails.busNumber && (
          <div className="stripe-summary-row">
            <span>Bus & Seat</span>
            <strong>
              {bookingDetails.busNumber} • Seat {bookingDetails.seatNumber || '-'}
            </strong>
          </div>
        )}
        {bookingDetails.routeName && (
          <div className="stripe-summary-row">
            <span>Route</span>
            <strong>{bookingDetails.routeName}</strong>
          </div>
        )}
        {(bookingDetails.fromStop || bookingDetails.toStop) && (
          <div className="stripe-summary-row">
            <span>Journey</span>
            <strong>
              {bookingDetails.fromStop || 'Start'} → {bookingDetails.toStop || 'End'}
            </strong>
          </div>
        )}
        {bookingDetails.travelDate && (
          <div className="stripe-summary-row">
            <span>Travel Date</span>
            <strong>{new Date(bookingDetails.travelDate).toLocaleString()}</strong>
          </div>
        )}
      </div>
    )}

    <div className="stripe-total-box">
      <span>Total Fare</span>
      <strong>
        Rs. {Number(amount || 0).toLocaleString('en-LK')}
      </strong>
    </div>

    {!isKeyConfigured ? (
      <div className="stripe-key-error">
        Stripe publishable key is not configured.
        <button type="button" onClick={onCancel}>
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

    <div className="stripe-secure-footer">
      <Lock size={14} />
      <span>Your payment is processed securely by Stripe.</span>
    </div>
  </div>
);

export default StripePayment;
