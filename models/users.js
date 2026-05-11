const mongoose = require("mongoose");
const Schema = mongoose.Schema;

const Booking = require("./bookings.js");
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
        type: Schema.Types.ObjectId,
        ref: "Booking",
      }
  ],
  // to store wishlist items
  wishlist: [
    {
      type: Schema.Types.ObjectId,
      ref: "Listing",
    },
  ],
  profilePic: {
        url: {
            type: String,
            default: "https://res.cloudinary.com/demo/image/upload/v1622550000/sample.jpg" // Default placeholder
        },
        filename: String
    },
    bio: String,
    phoneNumber: String
});

userSchema.plugin(passportLocalMongoose);

module.exports = mongoose.model("User", userSchema);
