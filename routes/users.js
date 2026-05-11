const express = require("express");
const router = express.Router();
const User = require("../models/users.js");
const wrapAsync = require("../utils/wrapAsync.js");
const passport = require("passport");
const multer = require('multer');
const { storage } = require('../cloudConfig.js');
const upload = multer({ storage });

const { savedRedirectUrl } = require("../middlewear.js");

const Listing = require("../models/listings.js");
const Review = require("../models/reviews.js");

const { isLoggedin } = require("../middlewear.js");

//using MVC controller to resturcture the functionality
const userController = require("../controllers/users.js");

//using router.route to combine multiple methods together for same route
router
  .route("/signup")
  .get(userController.renderSignupForm)
  .post(wrapAsync(userController.signup));

router
  .route("/login")
  .get(userController.renderLoginForm)
  .post(
    savedRedirectUrl,
    passport.authenticate("local", {
      failureRedirect: "/login",
      failureFlash: true,
    }),
    userController.login,
  );

router.get("/logout", userController.logout);


// route to update profile
router.route("/profile")
  .get(isLoggedin, wrapAsync(userController.renderProfile))
  .put(isLoggedin, upload.single("profilePic"), wrapAsync(userController.updateProfile));



// routes to get several activities page
router.get(
  "/activities/stays",
  isLoggedin,
  wrapAsync(userController.renderMyStays),
);
router.get(
  "/activities/wishlist",
  isLoggedin,
  wrapAsync(userController.renderMyWishlists),
);
router.get(
  "/activities/listings",
  isLoggedin,
  wrapAsync(userController.renderMyListings),
);

router.get(
  "/activities/stays/:bookingId",
  isLoggedin,
  wrapAsync(userController.renderBookingSummary),
);
router.get(
  "/activities/wishlist/:wishlistid",
  isLoggedin,
  wrapAsync(userController.showMyWishlist),
);
router.get(
  "/activities/listings/:listid",
  isLoggedin,
  wrapAsync(userController.showMyListing),
);

router.delete(
  "/activities/stays/:bookingId",
  isLoggedin,
  wrapAsync(userController.cancelBooking)
);



module.exports = router;
