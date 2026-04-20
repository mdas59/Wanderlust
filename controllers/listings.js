const axios = require("axios");
const Listing = require("../models/listings.js");
const User = require("../models/users.js");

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
  res.render("listings/show.ejs", { listing });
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
module.exports.confirmBooking = async (req, res) => {
  let { id } = req.params;
  let { checkIn, checkOut, guests } = req.body;

  const listing = await Listing.findById(id);
  const user = await User.findById(req.user._id);

  // server-side price calculation
  const d1 = new Date(checkIn);
  const d2 = new Date(checkOut);
  const diffDays = Math.ceil(Math.abs(d2 - d1) / (1000 * 60 * 60 * 24)) || 1;
  const totalPrice = listing.price * (parseInt(guests) + diffDays);

  // create a new booking object
  const newBooking = {
    listing: id,
    checkIn: d1,
    checkOut: d2,
    guests: parseInt(guests),
    totalPrice: totalPrice,
  };

  // push to User's booking array and save
  user.bookings.push(newBooking);
  const latestBooking = await user.save();
  // console.log(latestBooking);
  // console.log(user);
  req.flash("success", "Booking confirmed! Check your profile for details.");
  res.redirect(`/listings/${id}`);
};

// add/remove a listing to user's wishlist
module.exports.toggleWishlist = async (req, res) => {
  let { id } = req.params;
  let user = await User.findById(req.user._id);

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

  await user.save();
  if (isAdded) {
    req.flash("success", "Added to your wishlist.");
  } else {
    req.flash("success", "Removed from your wishlist.");
  }
  // send back JSON so the frontend can update the heart color without refreshing
  res.json({ success: true, isAdded });
};
