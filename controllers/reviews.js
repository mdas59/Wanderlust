const Listing = require("../models/listings.js");
const Review = require("../models/reviews.js");

// add a review
module.exports.createReview = async (req, res, next) => {
  let { id } = req.params;
  console.log(id);
  const listing = await Listing.findById(id);
  let newReview = new Review(req.body.review);
  newReview.author = req.user._id;
  // console.log(newReview);
  listing.reviews.push(newReview);
  await newReview.save();
  await listing.save();
  console.log("new review saved");
  //res.send("new review saved");
  req.flash("success", "new review created");
  res.redirect(`/listings/${listing._id}`);
};

// delete a review
module.exports.destroyReview = async (req, res) => {
  let { id, reviewId } = req.params;

  await Listing.findByIdAndUpdate(id, { $pull: { reviews: reviewId } });
  await Review.findByIdAndDelete(reviewId);
  req.flash("success", "review deleted");
  console.log("deleted review");
  res.redirect(`/listings/${listing._id}`);
};
