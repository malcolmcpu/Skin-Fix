const cloudinary = require('../config/cloudinary');

//HELPER FUNCTION FOR MULTER TO UPLOAD MULTIPLE PHOTOS TO CLOUDINARY
function uploadAllPhotos(photos, callbackFunction) {
  let uploaded = [];
  let i = 0;

  function uploadNextPhoto() {
    if (i === photos.length) {
      return callbackFunction(null, uploaded);
    }

    let stream = cloudinary.uploader.upload_stream(
      { folder: 'skinfix/clients', resource_type: 'image' },
      function (error, result) {
        if (error) {
          return callbackFunction(error, uploaded);
        }
        uploaded.push({
          url: result.secure_url,
          publicId: result.public_id,
        });
        i++;
        uploadNextPhoto();
      },
    );
    stream.end(photos[i].buffer);
  }
  uploadNextPhoto();
}

module.exports = uploadAllPhotos;
