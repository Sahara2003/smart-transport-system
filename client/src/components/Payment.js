import React from 'react';
import StripePayment from './StripePayment';
import './Payment.css';

const Payment = ({ ticketId, amount, bookingDetails, onSuccess, onCancel }) => {
  return (
    <div
      className="payment-modal-overlay"
      style={{
        position: 'fixed',
        inset: 0,
        background: 'rgba(15, 23, 42, 0.72)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        overflowY: 'auto',
        padding: 16,
        zIndex: 9999,
      }}
    >
      <StripePayment
        ticketId={ticketId}
        amount={amount}
        bookingDetails={bookingDetails}
        onSuccess={onSuccess}
        onCancel={onCancel}
      />
    </div>
  );
};

export default Payment;
