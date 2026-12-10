// app/models/product.js
let mongoose = require('mongoose');

let productSchema = mongoose.Schema({
  name: String,
  //exapmles => 'cleanser', 'treatment', 'moisturizer' or 'sunscreen'
  category: String,
  // examples => 'oily', 'dry', 'combination', and 'normal'
  skinTypes: [String],
  // the most important product property as of right now, criteria for matching products
  concerns: [String],
  sensitiveSafe: { type: Boolean, default: false },
  // examples => 'AM', 'PM' or 'AM + PM'
  usage: String,
  notes: String,
  // used to refer to the specific provider that uploaded the product
  provider: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
});

module.exports = mongoose.model('Product', productSchema);
