const mongoose = require("mongoose");
const Listing = require("../models/listings.js");
const initData = require("./data.js");

const MONGO_Cluster =process.env.MONGO_ATLAS_URL;
console.log(process.env.MONGO_ATLAS_URL);
main()
  .then((res) => console.log("connected to db"))
  .catch((err) => console.log("failed to connect"));

async function main() {
  await mongoose.connect(MONGO_Cluster);
}

const initDB = async () => {
  await Listing.deleteMany({});
  console.log(initData.data);
  await Listing.insertMany(initData.data);
  console.log("data was initialized");
};

//uncomment after succesful loggedin by a user to own all the listings
const updateOwnership = async () => {
  await Listing.updateMany({}, { owner: "69bc131f1c110ead06b3c67b" });
  console.log("All listings now owned by the primary user.");
  console.log(initData.data);
};

// initDB();
// updateOwnership();
