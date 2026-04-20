const User = require("../models/users.js");
const Listing = require("../models/listings.js");

// signup functionality
module.exports.signup = async (req, res, next) => {
  try {
    let { username, email, password } = req.body;
    const newUser = new User({ email, username });
    let registeredUser = await User.register(newUser, password);
    // console.log(registeredUser);
    req.login(registeredUser, (err) => {
      if (err) {
        return next(err);
      }
      req.flash("success", "welcome to wonderlust");
      res.redirect("/listings");
    });
  } catch (err) {
    req.flash("error", err.message);
    res.redirect("/signup");
  }
};

// render sugnup form
module.exports.renderSignupForm = (req, res) => {
  res.render("users/signup.ejs");
};

//render a login form
module.exports.renderLoginForm = (req, res) => {
  res.render("users/login.ejs");
};

//login functionality
module.exports.login = async (req, res) => {
  req.flash("success", "welcome back to wonderlust");
  let redirectUrl = res.locals.redirectUrl || "/listings";
  res.redirect(redirectUrl);
};

//logout functionality
module.exports.logout = (req, res, next) => {
  req.logout((err) => {
    if (err) {
      return next(err);
    }
    req.flash("success", "you are logged out");
    res.redirect("/listings");
  });
};

// activities functionality
module.exports.renderMyStays = async (req, res) => {
  // populate the 'listing' inside each booking object
  const user = await User.findById(req.user._id).populate({
    path: "bookings",
    populate: { path: "listing" },
  });
  res.render("listings/myStays.ejs", {
    bookings: user.bookings,
    activeTab: "stays",
  });
};

// render a specific booking summary
module.exports.renderBookingSummary = async (req, res) => {
  const { bookingId } = req.params;
  const user = await User.findById(req.user._id).populate({
    path: "bookings",
    populate: { path: "listing", populate: { path: "owner" } },
  });

  // find the specific booking from the user's array
  const booking = user.bookings.find((b) => b._id.toString() === bookingId);

  if (!booking) {
    req.flash("error", "Booking not found");
    return res.redirect("/activities/stays");
  }
  res.render("listings/bookingShow.ejs", { booking });
};

// render a page with wishlist items by a user
module.exports.renderMyWishlists = async (req, res) => {
  const user = await User.findById(req.user._id).populate("wishlist");
  res.render("listings/wishlists.ejs", {
    wishlists: user.wishlist,
    activeTab: "wishlist",
  });
};

// render a page with created listing items by a user
module.exports.renderMyListings = async (req, res) => {
  const myListings = await Listing.find({ owner: req.user._id });
  res.render("listings/myListings.ejs", { myListings, activeTab: "listings" });
};

// render a specific listing from the Wishlist
module.exports.showMyWishlist = async (req, res) => {
  let { wishlistid } = req.params; // Using 'id' from the route parameter
  const wishlist = await Listing.findById(wishlistid)
    .populate({
      path: "reviews",
      populate: { path: "author" },
    })
    .populate("owner");

  if (!wishlist) {
    req.flash("error", "The listing you are looking for does not exist!");
    return res.redirect("/activities/wishlist");
  }

  res.render("listings/wishlist.ejs", { wishlist });
};

// render a specific listing from 'My Listings'
module.exports.showMyListing = async (req, res) => {
  let { listid } = req.params;
  const list = await Listing.findById(listid)
    .populate({
      path: "reviews",
      populate: { path: "author" },
    })
    .populate("owner");

  if (!list) {
    req.flash("error", "Listing not found!");
    return res.redirect("/activities/listings");
  }

  res.render("listings/myListing.ejs", { list });
};
