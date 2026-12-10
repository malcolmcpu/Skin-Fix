//HELPER FUNCTION FOR RETRIEVING DERMATOLOGY OFFICES
function grabDerms(zipCode) {
  const zippopatumApiUrl = `https://api.zippopotam.us/us/${zipCode}`;
  let longitude = null;
  let latitude = null;

  return fetch(zippopatumApiUrl)
    .then((response) => response.json())
    .then((data) => {
      //console.log(data);
      longitude = data.places[0].longitude;
      latitude = data.places[0].latitude;
      console.log(longitude, latitude);

      //RUNNING SECOND FETCH TO RETRIEVE LIST OF DERMATOLOGIST IN ZIPCODE/LONG/LAT AREA

      return fetch(
        `https://api.geoapify.com/v2/places?categories=healthcare.clinic_or_praxis.dermatology&filter=circle:${longitude},${latitude},15000&bias=proximity:${longitude},${latitude}&limit=20&apiKey=889525d0d4284f278355330b69f461fb`,
      )
        .then((response) => response.json())
        .then((data) => {
          //console.log(data);
          return data.features;
        });
    });
}

module.exports = grabDerms;
