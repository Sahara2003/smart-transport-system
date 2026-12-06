import React from 'react';
import StripePayment from './StripePayment';
import './Payment.css';

const Payment = ({ ticketId, amount, onSuccess, onCancel }) => {
  return (
    <div
      className="payment-modal-overlay"
      style={{
        position: 'fixed',
        inset: 0,
        background: 'rgba(15, 23, 42, 0.65)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 16,
        zIndex: 2000,
      }}
    >
      <StripePayment
        ticketId={ticketId}
        amount={amount}
        onSuccess={onSuccess}
        onCancel={onCancel}
      />
    </div>
  );
};

export default Payment;
