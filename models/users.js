const mongoose = require("mongoose");
const Schema = mongoose.Schema;

const passportLocalMongoose = require("passport-local-mongoose").default;

const userSchema = new Schema({
  email: {
    type: String,
    required: true,
  },
  //passport-local-mongoose will automatically add the username, password and salt value

  // to store booking history
  bookings: [
    {
      listing: {
        type: Schema.Types.ObjectId,
        ref: "Listing",
      },
      checkIn: Date,
      checkOut: Date,
      guests: Number,
      totalPrice: Number,
    },
  ],
  // to store wishlist items
  wishlist: [
    {
      type: Schema.Types.ObjectId,
      ref: "Listing",
    },
  ],
});

userSchema.plugin(passportLocalMongoose);

module.exports = mongoose.model("User", userSchema);
