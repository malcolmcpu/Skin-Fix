// load the things we need
let mongoose = require('mongoose');
let bcrypt = require('bcrypt-nodejs');
const { type } = require('node:os');

// define the schema for our user model
let userSchema = mongoose.Schema({
  local: {
    email: String,
    password: String,
  },

  // ---- added for the skincare app ----
  role: String, // 'client' or 'provider'
  name: String,

  // provider only
  businessName: String,

  // client only
  skinType: String,
  concerns: [String],
  sensitive: { type: Boolean, default: false },
  provider: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  // url is used to refere to the link for accessing the media in Cloudinary
  photos: [{ url: String, publicId: String }],
  zipCode: {
    type: String,
    trim: true,
  },
  providerVerified: { type: Boolean, default: false },
});

// generating a hash
userSchema.methods.generateHash = function (password) {
  return bcrypt.hashSync(password, bcrypt.genSaltSync(8), null);
};

// checking if password is valid
userSchema.methods.validPassword = function (password) {
  return bcrypt.compareSync(password, this.local.password);
};

module.exports = mongoose.model('User', userSchema);
