const mongoose = require("mongoose");
const Schema = mongoose.Schema;

const Review = require("./reviews.js");

const listingSchema = new Schema({
  title: {
    type: String,
    required: true,
  },

  description: String,

  image: {
    url: String,
    filename: String,
  },
  price: Number,
  location: String,
  country: String,
  reviews: [
    {
      type: Schema.Types.ObjectId,
      ref: "Review",
    },
  ],
  owner: {
    type: Schema.Types.ObjectId,
    ref: "User",
  },
  geometry: {
    type: {
      type: String,
      enum: ["Point"],
    },
    coordinates: {
      type: [Number],
    },
  },

  category: {
    type: String,
    enum: [
      "mountain",
      "desert",
      "city",
      "pool",
      "castle",
      "camp",
      "farm",
      "beach",
      "lake",
      "cottage",
      "arctic",
      "forest",
    ],
  },
});

listingSchema.post("findOneAndDelete", async (listing) => {
  if (listing.reviews) {
    await Review.deleteMany({ _id: { $in: listing.reviews } });
  }
});

listingSchema.index({ geometry: "2dsphere" });
const Listing = mongoose.model("Listing", listingSchema);
module.exports = Listing;
