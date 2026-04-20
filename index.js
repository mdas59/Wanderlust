//to use env credentials

if (process.env.NODE_ENV != "production") {
  require("dotenv").config();
}

const express = require("express");
const ejs = require("ejs");
const mongoose = require("mongoose");
const path = require("path");
const methodOverride = require("method-override");
const ejsMate = require("ejs-mate");
const cookieParser = require("cookie-parser");
const session = require("express-session");
const MongoStore = require("connect-mongo").default;

const flash = require("connect-flash");
const passport = require("passport");
const LocalStrategy = require("passport-local");

//requiring the models for database
const Listing = require("./models/listings.js");
const Review = require("./models/reviews.js");
const User = require("./models/users.js");

const listingsRouter = require("./routes/listings.js");
const reviewsRouter = require("./routes/reviews.js");
const usersRouter = require("./routes/users.js");

//to throw an error if there is a problem in server side and DB
const wrapAsync = require("./utils/wrapAsync.js");
const ExpressError = require("./utils/ExpressError.js");

//for joi schema validation
const { listingSchema } = require("./schema.js");
const { reviewSchema } = require("./schema.js");

const MONGO_ATLAS_URL = process.env.MONGO_ATLAS_URL;

main()
  .then((res) => console.log("connected to db"))
  .catch((err) => console.log("failed to connect"));

async function main() {
  await mongoose.connect(MONGO_ATLAS_URL);
}

const app = express();

//using cookie parser as a middlewear to retrieve data from cookie
app.use(cookieParser("SecretCode4532"));

const store = MongoStore.create({
  mongoUrl: MONGO_ATLAS_URL,
  crypto: {
    secret: process.env.SECRET,
  },
  touchAfter: 24 * 3600,
});

store.on("err", () => {
  console.log("ERROR on MONGO SESSION STORE", err);
});

const sessionOptions = {
  store,
  secret: process.env.SECRET,
  resave: false,
  saveUninitialized: true,
  cookie: {
    expires: Date.now() + 1000 * 60 * 60 * 24 * 7,
    maxAge: 1000 * 60 * 60 * 7,
    httpOnly: true,
  },
};
//using a express-session as a middlewear to make stateful protocol
app.use(session(sessionOptions));

//using connect flash as a middlewear to flash messages in a session
app.use(flash());

//using passport middlewear for authentication
app.use(passport.initialize());
app.use(passport.session());
passport.use(new LocalStrategy(User.authenticate()));

//storing and removing user's information into the session
passport.serializeUser(User.serializeUser());
passport.deserializeUser(User.deserializeUser());

// storing user information and messages to display in our res.locals
app.use((req, res, next) => {
  res.locals.successmsg = req.flash("success");
  res.locals.errmsg = req.flash("error");
  res.locals.currentUser = req.user;
  console.log(res.locals.successmsg);
  next();
});

// use ejs-locals for all ejs templates:
app.engine("ejs", ejsMate);

app.set("view engine", "ejs");
app.set("views", path.join(__dirname, "views"));
app.use(express.urlencoded({ extended: true }));
app.use(methodOverride("_method"));
app.use(express.static(path.join(__dirname, "public")));
app.use("/listings", listingsRouter);
app.use("/listings/:id/reviews", reviewsRouter);
app.use("/", usersRouter);

//middlewear for error handling in database

app.use((err, req, res, next) => {
  let { status = 501, message = "something went wrong!" } = err;
  res.status(status).render("errors/error.ejs", { message });
});

const PORT = 8000;

app.listen(PORT, () => {
  console.log("app is running on 8000");
});
