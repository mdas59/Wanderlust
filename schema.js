const Joi = require("joi");

module.exports.listingSchema = Joi.object({
  listing: Joi.object({
    title: Joi.string().min(3).max(30).required(),
    description: Joi.string().min(30).required(),
    location: Joi.string().min(3).required(),
    country: Joi.string().min(3).required(),
    price: Joi.number().required(),
    image: Joi.object({
      url: Joi.string().allow("", null),
      filename: Joi.string().allow("", null),
    }).allow("", null),
    category: Joi.string().required(),
  }).required(),
});

module.exports.reviewSchema = Joi.object({
  review: Joi.object({
    comment: Joi.string().min(10).required(),
    rating: Joi.number().min(1).max(5).required(),
  }).required(),
});
