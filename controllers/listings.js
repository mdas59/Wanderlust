const axios = require("axios");
const Listing = require("../models/listings.js");
const User = require("../models/users.js");
const Booking = require("../models/bookings.js");
const Razorpay = require("razorpay");
const crypto = require("crypto");

const razorpay = new Razorpay({
    key_id: process.env.RAZORPAY_KEY_ID,
    key_secret: process.env.RAZORPAY_KEY_SECRET,
});


//all listings
module.exports.index = async (req, res) => {
  let { search, category } = req.query;
  let listings;

  // logic for Search Bar
  if (search) {
    // this searches by location, country, or title
    listings = await Listing.find({
      $or: [
        { location: { $regex: search, $options: "i" } },
        { country: { $regex: search, $options: "i" } },
        { title: { $regex: search, $options: "i" } },
        { category: { $regex: search, $options: "i" } },
      ],
    });
  }
  // logic for Category Filtering
  else if (category) {
    // special case for "trending"
    if (category === "trending") {
      let allListings = await Listing.find({});
      // shuffle the array randomly
      // use sort with Math.random() for a quick unique shuffle
      listings = allListings.sort(() => 0.5 - Math.random()).slice(0, 10); // return the first 10 unique items

      // for much larger databases later on we will use mongoose aggregate:
      // listings = await Listing.aggregate([{ $sample: { size: 10 } }]);
    } else {
      listings = await Listing.find({ category: category });
    }
  }
  // default (show all listings)
  else {
    listings = await Listing.find({});
  }
  // if no listings are found for the search
  if (listings.length === 0) {
    if (category) {
      req.flash("error", `Ooops! No listings found for "${category}"`);
    } else if (search) {
      req.flash("error", `Oops! There is no stay in "${search}"`);
    } else {
      req.flash("error", `Sorry! We can't find a stay for you"`);
    }
    return res.redirect("/listings");
  }

  res.render("listings/index.ejs", { listings });
};

// render a new form to create a listing
module.exports.renderAddForm = (req, res) => {
  console.log(req.user);

  res.render("listings/new.ejs");
};

// show a listing
module.exports.showListing = async (req, res, next) => {
  let { id } = req.params;
  const listing = await Listing.findById(id)
    .populate({
      path: "reviews",
      populate: {
        path: "author",
      },
    })
    .populate("owner");

  if (!listing) {
    req.flash("error", "listing you requested does not exist");
    res.redirect("/listings");
  }

  // to get all booking details for the listing
  let bookings = [];
  if (req.user && listing.owner._id.equals(req.user._id)) {
        const Booking = require("../models/bookings.js"); // Ensure path is correct
        bookings = await Booking.find({ listing: id })
            .populate("customer")
            .sort({ createdAt: -1 }); // recent to older
    }

  // check if user is a verified guest
    let canReview = false;
    if (req.user) {
        const pastBooking = await Booking.findOne({
            listing: id,
            customer: req.user._id,
            status: "confirmed",
            checkOut: { $lt: new Date() } // Checkout date is less than (before) now
        });
        if (pastBooking) {
            canReview = true;
        }
    }
  res.render("listings/show.ejs", { listing, bookings ,canReview});
};

// add a new listing
module.exports.createListing = async (req, res, next) => {
  try {
    //  call the Geocoding API
    const query = encodeURIComponent(req.body.listing.location);
    const response = await axios.get(
      `https://geocode.maps.co/search?q=${query}&api_key=${process.env.MAP_API_KEY}`,
    );

    if (response.data && response.data.length > 0) {
      const lat = response.data[0].lat;
      const lon = response.data[0].lon;
      console.log(lat, lon);
      const geometry = {
        type: "Point",
        coordinates: [parseFloat(lon), parseFloat(lat)],
      };

      const url = req.file ? req.file.path : "";
      const filename = req.file ? req.file.filename : "";

      console.log(url, "..", filename);

      const newListing = new Listing(req.body.listing);

      newListing.owner = req.user._id;
      newListing.image = { url, filename };
      console.log(req.user);
      newListing.geometry = geometry;

      let savedlisting = await newListing.save();
      console.log(savedlisting);
      req.flash("success", "New listing created");
      res.redirect("/listings");
    } else {
      req.flash("error", "Address not found. Please be more specific!");
      return res.redirect("/listings/new");
    }
  } catch (error) {
    console.error("CREATE LISTING ERROR:", error);
    req.flash("error", "Something went wrong with the location service.");
    res.redirect("/listings/new");
  }
};

// render edit form
module.exports.renderEditForm = async (req, res, next) => {
  let { id } = req.params;
  const listing = await Listing.findById(id);
  if (!listing) {
    req.flash("error", "listing you requested does not exist");
    res.redirect("/listings");
  }
  let imageUrl = listing.image.url;
  let editImageUrl = imageUrl.replace("/upload", "/upload/w_250");

  res.render("listings/edit.ejs", { listing, editImageUrl });
};

//edit a listing
module.exports.updateListing = async (req, res, next) => {
  let { id } = req.params;

  let listing = await Listing.findByIdAndUpdate(id, { ...req.body.listing });

  if (typeof req.file != "undefined") {
    const url = req.file.path;
    const filename = req.file.filename;
    listing.image = { url, filename };
    await listing.save();
  }
  req.flash("success", "listing updated successfully");
  res.redirect("/listings");
  // res.redirect(`/listings/${id}`);
};

//delete a listing
module.exports.destroyListing = async (req, res, next) => {
  let { id } = req.params;
  const listing = await Listing.findByIdAndDelete(id);
  console.log("deleted listing ", listing);
  req.flash("success", "listing deleted");
  res.redirect("/listings");
};

// render a form to book a listing
module.exports.bookListing = async (req, res, next) => {
  let { id } = req.params;
  const listing = await Listing.findById(id).populate("owner");

  //   console.log(listing);
  if (!listing) {
    req.flash("error", "listing you requested does not exist");
    res.redirect("/listings");
  }
  res.render("listings/booking.ejs", { listing });
};

// confirm booking of a listing
module.exports.renderCheckout= async (req, res) => {
  let { id } = req.params;
  let { checkIn, checkOut, guests } = req.body;

  const listing = await Listing.findById(id);

  // server-side price calculation
  const d1 = new Date(checkIn);
  const d2 = new Date(checkOut);
  const diffDays = Math.ceil(Math.abs(d2 - d1) / (1000 * 60 * 60 * 24)) || 1;
  const totalPrice = listing.price * (parseInt(guests) + diffDays);

  // Turn Rupees to Paisa
    const options = {
        amount: totalPrice * 100, 
        currency: "INR",
        receipt: `receipt_${Date.now()}`,
    };
  // render the payment page 
  try {
        const order = await razorpay.orders.create(options);
        res.render("listings/checkout.ejs", { 
            listing, 
            bookingDetails: { checkIn, checkOut, guests, totalPrice },
            orderId: order.id,
            keyId: process.env.RAZORPAY_KEY_ID
        });
    } catch (err) {
        console.log(err);
        req.flash("error", "Payment gateway error. Try again later.");
        res.redirect(`/listings/${id}`);
    }
  
};

// process the payment 
module.exports.processPayment = async (req, res) => {
    let { id } = req.params;
    let { paymentId, orderId, paymentMethod,signature, checkIn, checkOut, guests } = req.body;

    // verify Razorpay sign
    const hmac = crypto.createHmac("sha256", process.env.RAZORPAY_KEY_SECRET);
    hmac.update(orderId + "|" + paymentId);
    const generatedSignature = hmac.digest("hex");

    if (generatedSignature === signature) {
    // if valid sign
    const listing = await Listing.findById(id);
    const user = await User.findById(req.user._id);


    const d1 = new Date(checkIn);
    const d2 = new Date(checkOut);
    const diffDays = Math.ceil(Math.abs(d2 - d1) / (1000 * 60 * 60 * 24)) || 1;
    const totalPrice = listing.price * diffDays;

  // new Booking document
    const newBooking = new Booking({
        listing: id,
        customer:req.user._id,
        checkIn: d1,
        checkOut: d2,
        guests: parseInt(guests),
        totalPrice: totalPrice,
        paymentStatus: "confirmed",
        paymentMethod: paymentMethod
    });

    await newBooking.save();

    //Push the Booking ID to the User's bookings array
    user.bookings.push(newBooking._id);
    await user.save();

    req.flash("success", "Payment Successful! Your trip is booked.");
    res.redirect("/activities/stays"); 
    } 
    
    else {
        req.flash("error", "Payment verification failed!");
        res.redirect(`/listings/${id}`);
    }
};


// add/remove a listing to user's wishlist
module.exports.toggleWishlist = async (req, res) => {
  let { id } = req.params;
  let user = await User.findById(req.user._id);

  // ensure wishlist exists as an array
  if (!user.wishlist) {
    user.wishlist = [];
  }

  // check if listing is already in wishlist
  let index = user.wishlist.indexOf(id);
  let isAdded;

  if (index === -1) {
    user.wishlist.push(id);
    isAdded = true;
  } else {
    user.wishlist.splice(index, 1);
    isAdded = false;
  }

  try {
    // save the user
    await user.save();
    console.log("Save successful!");
    if (isAdded) {
      req.flash("success", "Added to your wishlist.");
    } else {
      req.flash("success", "Removed from your wishlist.");
    }
    res.json({ success: true, isAdded });
  } catch (err) {
    //force print the error
    console.error("Error message:", err.message);
    console.error("Validation errors:", err.errors);
    res.status(500).json({ success: false, error: err.message });
  }
};
