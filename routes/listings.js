const express = require("express");
const router = express.Router();
const ejs = require("ejs");

//to parse multipart/form-data
const multer = require("multer");

//using cloudinary with multer
const { storage } = require("../cloudconfig.js");

// const upload = multer({dest: "uploads/"});
const upload = multer({ storage });

const Listing = require("../models/listings.js");
const Review = require("../models/reviews.js");

const {
  isLoggedin,
  isOwner,
  isNotOwner,
  validateListing,
} = require("../middlewear.js");

//using MVC controller to resturcture the functionality
const listingController = require("../controllers/listings.js");

//to throw an error if there is a problem in server side and DB
const wrapAsync = require("../utils/wrapAsync.js");

//render a form to add a listing
router.get("/new", isLoggedin, listingController.renderAddForm);

//using router.route to combine multiple methods together for same route

//render a form to create a new listing and to show all listings
router
  .route("/")
  .get(wrapAsync(listingController.index))
  .post(
    isLoggedin,
    upload.single("listing[image]"),
    validateListing,
    wrapAsync(listingController.createListing),
  );

//render a form to show, edit and delete a listing
router
  .route("/:id")
  .get(wrapAsync(listingController.showListing))
  .put(
    isLoggedin,
    isOwner,
    upload.single("listing[image]"),
    validateListing,
    wrapAsync(listingController.updateListing),
  )
  .delete(isLoggedin, isOwner, wrapAsync(listingController.destroyListing));

//render a form to book a listing and confirm a listing
router
  .route("/:id/booking")
  .get(isLoggedin, isNotOwner, wrapAsync(listingController.bookListing))
  .post(isLoggedin, isNotOwner, wrapAsync(listingController.renderCheckout));

// confirm payment
router.post("/:id/book/process", isLoggedin, wrapAsync(listingController.processPayment));

// adding a listing to user's wishlist
router.post(
  "/:id/wishlist",
  isLoggedin,
  isNotOwner,
  wrapAsync(listingController.toggleWishlist),
);

//render a form to edit a listing
router.get(
  "/:id/edit",
  isLoggedin,
  isOwner,
  wrapAsync(listingController.renderEditForm),
);

module.exports = router;
