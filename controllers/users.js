const User = require("../models/users.js");
const Listing = require("../models/listings.js");
const Booking = require("../models/bookings.js");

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


module.exports.renderProfile = async (req, res) => {
    const user = await User.findById(req.user._id);
    res.render("users/profile.ejs", { user });
};

// update user profile details
module.exports.updateProfile = async (req, res) => {
    let { bio, phoneNumber } = req.body;
    let user = await User.findById(req.user._id);
    
    // text fields
    user.bio = bio;
    user.phoneNumber = phoneNumber;

    //image if a new one is uploaded
  
    const url = req.file ? req.file.path : "";
    const filename = req.file ? req.file.filename : "";
    user.profilePic = { url: url, filename: filename };
    
    
    await user.save();
    req.flash("success", "Profile updated successfully!");
    res.redirect("/profile");
};


// activities functionality
module.exports.renderMyStays = async (req, res) => {
  try {
    const user = await User.findById(req.user._id).populate({
      path: "bookings",
      populate: { path: "listing" },
    });
    const userBookings = user.bookings || [];

    res.render("listings/myStays", {
      bookings: userBookings,
      activeTab: "stays",
    });
  } catch (err) {
    console.error("Database Error:", err);
    res.status(500).send("Internal Server Error");
  }
};

// render a specific booking summary
module.exports.renderBookingSummary = async (req, res) => {
  const { bookingId } = req.params;

  const booking = await Booking.findById(bookingId).populate("listing");

  if (!booking) {
    req.flash("error", "Booking not found");
    return res.redirect("/activities/stays");
  }
  res.render("listings/bookingShow.ejs", {booking});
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

  // to get all booking details for the listing
  let bookings = [];
  if (req.user && list.owner._id.equals(req.user._id)) {
        const Booking = require("../models/bookings.js"); // Ensure path is correct
        bookings = await Booking.find({ list: listid })
            .populate("customer")
            .sort({ createdAt: -1 }); // recent to older
    }
  res.render("listings/myListing.ejs", { list, bookings });
};

// cancel a booking
module.exports.cancelBooking = async (req, res) => {
    let { bookingId } = req.params;
    
  //  find the booking document
    const booking= await Booking.findById(bookingId);

    if (!booking) {
        req.flash("error", "Booking not found.");
        return res.redirect("/activities/stays");
    }

    // delete the reference from the User's booking array
    // await User.findByIdAndUpdate(req.user._id, { $pull: { bookings: bookingId } });

    // refund logic
    //live app: await razorpay.payments.refund(booking.paymentId);
    
    booking. paymentStatus = "cancelled";
    booking.refundId = "REFUND_" + Math.random().toString(36).substr(2, 9).toUpperCase();
    await booking.save();

    req.flash("success", "Booking cancelled successfully.");
    res.redirect("/activities/stays");
};