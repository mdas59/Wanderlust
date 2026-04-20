const express = require("express");
const router = express.Router({ mergeParams: true });

const Listing = require("../models/listings.js");
const Review = require("../models/reviews.js");

const {
  validateReview,
  isLoggedin,
  isReviewAuthor,
} = require("../middlewear.js");

//to throw an error if there is a problem in server side and DB
const wrapAsync = require("../utils/wrapAsync.js");

//using MVC controller to resturcture the functionality
const reviewController = require("../controllers/reviews.js");

//add a review to a listing
router.post(
  "/",
  isLoggedin,
  validateReview,
  wrapAsync(reviewController.createReview),
);

//delete a review
router.delete(
  "/:reviewId",
  isLoggedin,
  isReviewAuthor,
  wrapAsync(reviewController.destroyReview),
);

module.exports = router;
