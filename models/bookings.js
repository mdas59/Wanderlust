const mongoose = require("mongoose");
const Schema = mongoose.Schema;

const bookingSchema = new Schema({
    listing: {
        type: Schema.Types.ObjectId,
        ref: "Listing",
        required: true
    },
    customer: {
        type: Schema.Types.ObjectId,
        ref: "User",
        required: true
    },
    checkIn: {
        type: Date,
        required: true
    },
    checkOut: {
        type: Date,
        required: true
    },
    guests: {
        type: Number,
        default: 1
    },
    totalPrice: {
        type: Number,
        required: true
    },
    //Tracking payment
    paymentMethod: {
        type: String,
        enum: ["card", "upi", "cash_on_arrival"],
    },
    paymentStatus: {
        type: String,
        enum: ["confirmed","pending", "paid", "partially_paid", "refunded", "cancelled"],
        default: "pending"
    },
    razorpayOrderId: String,
    razorpayPaymentId: String,
    razorpayRefundtId: String,
    //Financial breakdown
    amountPaid: {
        type: Number,
        default: 0
    },
    bookingFee: { // Non-refundable fee for cash on arrival
        type: Number, 
        default: 0
    },
    
    createdAt: {
        type: Date,
        default: Date.now
    }
});

module.exports = mongoose.model("Booking", bookingSchema);