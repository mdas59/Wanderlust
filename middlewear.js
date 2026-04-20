const Listing = require("./models/listings.js");
const Review = require("./models/reviews.js");
const ExpressError = require("./utils/ExpressError.js");

//for joi schema validation
const { listingSchema } = require("./schema.js");

//for joi schema validation
const { reviewSchema } = require("./schema.js");

//using middlewear for schema server validation using joi
module.exports.validateReview = (req, res, next) => {
  let { error } = reviewSchema.validate(req.body);

  if (error) {
    let errMsg = error.details.map((el) => el.message).join(",");
    throw new ExpressError(400, errMsg);
  } else {
    next();
  }
};

//using middlewear for schema server validation using joi
module.exports.validateListing = (req, res, next) => {
  let { error } = listingSchema.validate(req.body);

  if (error) {
    let errMsg = error.details.map((el) => el.message).join(",");
    throw new ExpressError(400, errMsg);
  } else {
    next();
  }
};

//using middlewear for to check if the user is logged in using passport
module.exports.isLoggedin = (req, res, next) => {
  console.log(req.user);
  console.log(req.path, "..", req.originalUrl);
  if (!req.isAuthenticated()) {
    //saving redirect url if user is not logged in
    req.session.redirectUrl = req.originalUrl;

    req.flash("error", "you must be logged in to create a listing");
    return res.redirect("/login");
  }
  next();
};

//using middlewear to redirect the user to their previous page after logging in using passport and res.locals
module.exports.savedRedirectUrl = (req, res, next) => {
  if (req.session.redirectUrl) {
    res.locals.redirectUrl = req.session.redirectUrl;
  }
  next();
};

//using middlewear for to check if the user is the owner of current listing
module.exports.isOwner = async (req, res, next) => {
  let { id } = req.params;
  let listing = await Listing.findById(id);
  if (!listing.owner.equals(res.locals.currentUser._id)) {
    req.flash("error", "you are not the owner of this listing");
    return res.redirect(`/listings/${id}`);
  }
  next();
};

//using middlewear for to check if the user is not the owner of current listing
module.exports.isNotOwner = async (req, res, next) => {
  let { id } = req.params;
  let listing = await Listing.findById(id);
  if (listing.owner.equals(res.locals.currentUser._id)) {
    req.flash("error", "You cannot book your own listing!");
    return res.redirect(`/listings/${id}`);
  }
  next();
};

//using middlewear for to check if the user is the author of current review
module.exports.isReviewAuthor = async (req, res, next) => {
  let { id, reviewId } = req.params;
  let review = await Review.findById(reviewId);
  if (!review.author.equals(res.locals.currentUser._id)) {
    req.flash("error", "you are not the author of this review");
    return res.redirect(`/listings/${id}`);
  }
  next();
};
