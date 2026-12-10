let User = require('./models/user');
let Product = require('./models/product');
// const cloudinary = require('../config/cloudinary');
const upload = require('./multer');
const uploadAllPhotos = require('./uploadAllPhotos');
const grabDerms = require('./grabDerms');

module.exports = function (app, passport, db, ObjectId) {
  // normal routes ===============================================================

  // LANDING PAGE ============================
  app.get('/', function (req, res) {
    res.render('index.ejs');
  });

  // CHOOSING WHICH USER TYPE TO SIGN UP AS (client vs provider)
  app.get('/choose', function (req, res) {
    res.render('choose.ejs');
  });

  // SENDING LOGGED IN USERS TO THEIR RESPECTIVE HOME SCREENS/DASHBOARDS
  app.get('/dashboard', isLoggedIn, function (req, res) {
    if (req.user.role === 'provider') {
      res.redirect('/provider/dashboard');
    } else {
      res.redirect('/client/dashboard');
    }
  });

  /*-------------------------------- CLIENT SECTION --------------------------------*/

  // client dashboard: the routine built from their provider's products

  // SERVING UP THE LOGGED IN CLIENT PAGE/DASHBOARD
  app.get('/client/dashboard', isClient, function (req, res) {
    User.findById(req.user.provider, async function (err, provider) {
      if (err) return console.log(err);

      //RETRIEVING API SEARCH RESULTS TO DISPLAY INTO CLIENT DASHBOARD VIEW
      let dermOffices = [];
      if (req.user?.providerVerified) {
        try {
          dermOffices = await grabDerms(req.user.zipCode);
          dermOffices = dermOffices.filter(
            (office) => office.properties.contact?.phone,
          );
          //console.log(dermOffices);
        } catch (err) {
          console.error('Derm Lookup Failed: ', err.message);
        }
      }

      // request for matching products set up for proper products to display
      Product.find({ provider: req.user.provider })
        .sort({ _id: 1 })
        .exec(function (err, products) {
          if (err) return console.log(err);

          let routine = matchRoutine(products, req.user);
          res.render('client-dashboard.ejs', {
            user: req.user,
            provider: provider,
            routine: routine,
            dermOffices: dermOffices,
          });
        });
    });
  });

  /*SERVING UP ROUTE FOR CLIENT TO VIEW AND EDIT ANY OF THEIR ANSWERS 
  SUBMITTED FROM THE SIGN UP PAGE*/

  app.get('/client/profile', isClient, function (req, res) {
    User.find({ role: 'provider' }, function (err, providers) {
      if (err) return console.log(err);
      res.render('edit-profile.ejs', {
        user: req.user,
        providers: providers,
      });
    });
  });

  // ROUTE FOR SERVING UP ANY PROFILE ANSWER CHANGES/UPDATES (no changing of email or password though)
  app.post('/client/profile', isClient, function (req, res) {
    if (!req.body.name || !req.body.skinType || !req.body.provider) {
      return res.redirect('/client/profile');
    }

    req.user.name = req.body.name;
    req.user.skinType = req.body.skinType;
    req.user.concerns = req.body.concerns || []; // if no boxes are checked off -> is undefined -> used as an empty list
    req.user.sensitive = req.body.sensitive === 'yes';
    req.user.provider = req.body.provider;
    req.user.zipCode = req.body.zipCode;

    //ANY TIME THE CLIENT EDITS OR MAKES CHANGES, THEIR "providerVerified" is set back to false
    req.user.providerVerified = false;
    console.log(req.user);

    req.user.save(function (err) {
      if (err) {
        console.log(err);
        return res.redirect('/client/profile');
      }
      res.redirect('/client/dashboard');
    });
  });

  /*-------------------------------- PROVIDER SECTION --------------------------------*/

  /*------------------------- OLD DASHBOARD ROUTE -------------------------*/
  // app.get('/provider/dashboard', isProvider, function (req, res) {
  //   Product.find({ provider: req.user._id }, function (err, products) {
  //     if (err) return console.log(err);
  //     res.render('provider-dashboard.ejs', {
  //       user: req.user,
  //       products: products,
  //     });
  //   });
  // });

  //ROUTE SERVING UP THE LOGGED IN PROVIDER'S DASHBOARD/HOME PAGE
  app.get('/provider/dashboard', isProvider, function (req, res) {
    User.find(
      { role: 'client', provider: req.user._id },
      function (err, clients) {
        if (err) {
          return console.log(err);
        }
        res.render('provider-dashboard.ejs', {
          user: req.user,
          clients: clients,
        });
      },
    );
  });

  //ROUTE SERVING UP ALL OF THE LOGGED IN PROVIDER'S ADDED PRODUCTS
  app.get('/provider/products', isProvider, function (req, res) {
    Product.find({ provider: req.user._id }, function (err, products) {
      if (err) {
        return console.log(err);
      }
      res.render('provider-products.ejs', {
        user: req.user,
        products: products,
      });
    });
  });

  // ROUTE SERVING UP ALL OF THE CLIENTS LINK TO A LOGGED IN PROVIDER
  app.get('/provider/clients', isProvider, function (req, res) {
    User.find(
      { role: 'client', provider: req.user._id },
      function (err, clients) {
        if (err) return console.log(err);
        res.render('clients.ejs', {
          user: req.user,
          clients: clients,
        });
      },
    );
  });

  // SERVING UP THE ROUTE FOR LOGGED IN PROVIDER TO GET TO THE ADD NEW PRODUCT PAGE
  app.get('/provider/products/new', isProvider, function (req, res) {
    res.render('add-product.ejs', {
      user: req.user,
      message: req.flash('productMessage'),
    });
  });

  // ROUTE FOR LOGGED IN PROVIDER TO ADD NEW PRODUCT TO DATABASE FROM THE ADD NEW PRODUCT VIEW PAGE
  app.post('/provider/products', isProvider, function (req, res) {
    // checkboxes can't be "required" in HTML, so check for a skin type here
    if (!req.body.skinTypes) {
      req.flash('productMessage', 'Please choose at least one skin type.');
      return res.redirect('/provider/products/new');
    }

    let newProduct = new Product();
    newProduct.name = req.body.name;
    newProduct.category = req.body.category;
    newProduct.usage = req.body.usage;
    newProduct.skinTypes = req.body.skinTypes;
    newProduct.concerns = req.body.concerns || []; // if the provider doesn't check off any boxes -> is undefined -> used as an empty list
    newProduct.sensitiveSafe = req.body.sensitiveSafe === 'yes';
    newProduct.notes = req.body.notes;
    newProduct.provider = req.user._id;

    newProduct.save(function (err) {
      if (err) return console.log(err);
      res.redirect('/provider/dashboard');
    });
  });

  /*-------------------- ROUTES FOR PROVIDER EDITING THE CLIENTS SKIN CONCERNS --------------------*/
  //options available for the Provider to set on client surver edits
  const EDIT_SKIN_TYPES = ['oily', 'dry', 'combination', 'normal'];
  const EDIT_CONCERNS = ['acne', 'dryness', 'redness', 'dullness', 'aging'];

  // SERVING UP THE ROUTE FOR LOGGED IN PROVIDER TO GET TO THE EDIT CLIENT DETAILS PAGE
  app.get('/provider/clients/:id/edit', isProvider, function (req, res) {
    User.findOne(
      { _id: req.params.id, role: 'client', provider: req.user._id },
      function (err, client) {
        if (err || !client) {
          return res.redirect('/provider/dashboard');
        }
        res.render('edit-client.ejs', {
          user: req.user,
          clientUser: client,
          skinTypes: EDIT_SKIN_TYPES,
          concerns: EDIT_CONCERNS,
        });
      },
    );
  });

  //route for updating the Client's skin preferences with Provider's updates
  app.post('/provider/clients/:id/edit', isProvider, function (req, res) {
    User.findOne(
      { _id: req.params.id, role: 'client', provider: req.user._id },
      function (err, client) {
        if (err || !client) {
          return res.redirect('/provider/dashboard');
        }

        if (!EDIT_SKIN_TYPES.includes(req.body.skinType)) {
          return res.redirect('/provider/clients/' + client._id + '/edit');
        }

        let concerns = req.body.concerns || [];
        if (!Array.isArray(concerns)) {
          concerns = [concerns];
        }

        client.skinType = req.body.skinType;
        client.concerns = concerns.filter(function (concern) {
          return EDIT_CONCERNS.includes(concern);
        });
        //PROVIDER SAVING CLIENT EDITS, WILL ACTIVATE "providerVerified" which will make suggested dermatology offices visible in client dashboard
        client.providerVerified = true;

        client.save(function (err) {
          if (err) {
            console.log(err);
            return res.redirect('/provider/dashboard');
          }
          res.redirect('/provider/dashboard');
        });
      },
    );
  });

  /*-------------------- ROUTES FOR PROVIDER EDITING THEIR OWN PRODUCTS --------------------*/
  const EDIT_PRODUCT_CATEGORIES = [
    'cleanser',
    'treatment',
    'moisturizer',
    'sunscreen',
  ];
  const EDIT_PRODUCT_USAGES = ['AM + PM', 'AM', 'PM'];

  //SERVING UP THE PRODUCT EDITING PAGE
  app.get('/provider/products/:id/edit', isProvider, function (req, res) {
    Product.findOne(
      { _id: req.params.id, provider: req.user._id },
      function (err, product) {
        if (err || !product) return res.redirect('/provider/products');
        res.render('edit-product.ejs', {
          user: req.user,
          product: product,
          categories: EDIT_PRODUCT_CATEGORIES,
          usages: EDIT_PRODUCT_USAGES,
          skinTypes: EDIT_SKIN_TYPES,
          concerns: EDIT_CONCERNS,
        });
      },
    );
  });

  //SERVING UP ANY PRODUCT EDITS THAT WERE MADE BACK TO DATABASE
  app.post('/provider/products/:id/edit', isProvider, function (req, res) {
    Product.findOne(
      { _id: req.params.id, provider: req.user._id },
      function (err, product) {
        if (err || !product) return res.redirect('/provider/products');

        let name = (req.body.name || '').trim();

        let skinTypes = req.body.skinTypes || [];
        if (!Array.isArray(skinTypes)) skinTypes = [skinTypes];
        skinTypes = skinTypes.filter(function (skinType) {
          return EDIT_SKIN_TYPES.includes(skinType);
        });

        let concerns = req.body.concerns || [];
        if (!Array.isArray(concerns)) concerns = [concerns];
        concerns = concerns.filter(function (concern) {
          return EDIT_CONCERNS.includes(concern);
        });

        if (
          !name ||
          !EDIT_PRODUCT_CATEGORIES.includes(req.body.category) ||
          !EDIT_PRODUCT_USAGES.includes(req.body.usage) ||
          skinTypes.length === 0
        ) {
          return res.redirect('/provider/products/' + product._id + '/edit');
        }

        product.name = name;
        product.category = req.body.category;
        product.usage = req.body.usage;
        product.skinTypes = skinTypes;
        product.concerns = concerns;
        product.sensitiveSafe = req.body.sensitiveSafe === 'yes';
        product.notes = (req.body.notes || '').trim();

        product.save(function (err) {
          if (err) {
            console.log(err);
            return res.redirect('/provider/products/' + product._id + '/edit');
          }
          res.redirect('/provider/products/');
        });
      },
    );
  });

  //ROUTE FOR DELETING A PRODUCT
  app.post('/provider/products/:id/delete', isProvider, function (req, res) {
    Product.deleteOne(
      { _id: req.params.id, provider: req.user._id },
      function (err) {
        if (err) {
          console.log(err);
        }
        res.redirect('/provider/products');
      },
    );
  });

  // PROFILE SECTION (leftover from the template) =========================
  app.get('/profile', isLoggedIn, function (req, res) {
    db.collection('messages')
      .find()
      .toArray((err, result) => {
        if (err) return console.log(err);
        res.render('profile.ejs', {
          user: req.user,
          //what's held in the 'messages' key, has to be referred to in profile.ejs
          messages: result,
        });
      });
  });

  // LOGOUT ==============================
  app.get('/logout', function (req, res) {
    req.logout(() => {
      console.log('User has logged out!');
    });
    res.redirect('/');
  });

  // =============================================================================
  // AUTHENTICATE (FIRST LOGIN) ==================================================
  // =============================================================================

  // locally --------------------------------
  // LOGIN ===============================
  // show the login form
  app.get('/login', function (req, res) {
    res.render('login.ejs', { message: req.flash('loginMessage') });
  });

  // WE'RE USING APP.POST FOR AUTHENTICATION ON LOGIN, BECAUSE APP.GET IS ALREADY BEING USED TO SIMPLY SERVE UP LOGIN PAGE; AND B/C WE ARE USING A FORM THE .POST METHOD IS THE DEFAULT METHOD WHEN USING A FORM

  // process the login form
  app.post(
    '/login',
    passport.authenticate('local-login', {
      successRedirect: '/dashboard', // /dashboard sends each role to its own dashboard
      failureRedirect: '/login', // redirect back to the login page if there is an error
      failureFlash: true, // allow flash messages
    }),
  );

  // SIGNUP =================================
  // /signup used to be the one signup page; now users pick client or provider first
  app.get('/signup', function (req, res) {
    res.redirect('/choose');
  });

  // client signup: show the form (it needs the providers for the dropdown)
  app.get('/signup/client', function (req, res) {
    User.find({ role: 'provider' }, function (err, providers) {
      if (err) return console.log(err);
      res.render('signup-client.ejs', {
        message: req.flash('signupMessage'),
        providers: providers,
      });
    });
  });

  /*SET UP FOR CONFIGURING POST ROUTE OF PHOTOS TO SEND TO CLOUDINARY */

  function sendSignUpPhotos(req, res, next) {
    upload.fields([
      { name: 'photo1', maxCount: 1 },
      { name: 'photo2', maxCount: 1 },
      { name: 'photo3', maxCount: 1 },
    ])(req, res, function (err) {
      if (err) {
        let msg = err.message;
        if (err.code === 'LIMIT_UNEXPECTED_FILE') {
          msg = 'You can upload up to 3 photos.';
        }
        if (err.code === 'LIMIT_FILE_SIZE') {
          msg = 'Each photo must be 5 Megabytes or smaller.';
        }
        req.flash('signupMessage', msg);
        return res.redirect('/signup/client');
      }
      next();
    });
  }

  // provider signup: show the form
  app.get('/signup/provider', function (req, res) {
    res.render('signup-provider.ejs', { message: req.flash('signupMessage') });
  });

  // process the client signup form
  app.post(
    '/signup/client',
    sendSignUpPhotos,
    passport.authenticate('local-signup', {
      // successRedirect: '/dashboard', // redirect to the client dashboard
      failureRedirect: '/signup/client', // redirect back to the signup page if there is an error
      failureFlash: true, // allow flash messages
    }),
    function (req, res) {
      let files = [];
      ['photo1', 'photo2', 'photo3'].forEach(function (name) {
        if (req.files && req.files[name]) {
          files.push(req.files[name][0]);
        }
      });
      if (files.length === 0) {
        return res.redirect('/dashboard');
      }

      uploadAllPhotos(files, function (error, uploaded) {
        if (error) console.log(error);
        req.user.photos = uploaded;
        req.user.save(function (err) {
          if (err) {
            console.log(err);
          }
          res.redirect('/dashboard');
        });
      });
    },
  );

  // process the provider signup form
  app.post(
    '/signup/provider',
    passport.authenticate('local-signup', {
      successRedirect: '/dashboard', // redirect to the provider dashboard
      failureRedirect: '/signup/provider', // redirect back to the signup page if there is an error
      failureFlash: true, // allow flash messages
    }),
  );

  // =============================================================================
  // UNLINK ACCOUNTS =============================================================
  // =============================================================================
  // used to unlink accounts. for social accounts, just remove the token
  // for local account, remove email and password
  // user account will stay active in case they want to reconnect in the future

  // local -----------------------------------
  app.get('/unlink/local', isLoggedIn, function (req, res) {
    let user = req.user;
    user.local.email = undefined;
    user.local.password = undefined;
    user.save(function (err) {
      res.redirect('/profile');
    });
  });
};

// route middleware to ensure user is logged in
function isLoggedIn(req, res, next) {
  if (req.isAuthenticated()) return next();

  res.redirect('/');
}

// route middleware: logged in AND a client
function isClient(req, res, next) {
  if (req.isAuthenticated() && req.user.role === 'client') return next();

  res.redirect('/');
}

// route middleware: logged in AND a provider
function isProvider(req, res, next) {
  if (req.isAuthenticated() && req.user.role === 'provider') return next();

  res.redirect('/');
}

// -------------------------------------  PRODUCT MATCHING LOGIC  ---------------------------------------------

// For each routine step, logic is setup to pull the first match.
function matchRoutine(products, client) {
  let steps = ['cleanser', 'treatment', 'moisturizer', 'sunscreen'];
  let routine = {};

  for (let i = 0; i < steps.length; i++) {
    let step = steps[i];
    routine[step] = null;

    for (let j = 0; j < products.length; j++) {
      let product = products[j];

      // it has to be a product for this step
      if (product.category !== step) continue;

      // RULE 1: sensitive skin -> only products marked sensitiveSafe
      if (client.sensitive && !product.sensitiveSafe) continue;

      // RULE 2: the product has to suit the client's skin type
      if (product.skinTypes.indexOf(client.skinType) === -1) continue;

      // RULE 3: a treatment has to target at least one of the client's concerns
      if (step === 'treatment' && !sharesAConcern(product, client)) continue;

      routine[step] = product;
      break; // first match wins, move on to the next step
    }
  }

  return routine;
}

// true if the product targets at least one concern the client picked
function sharesAConcern(product, client) {
  for (let k = 0; k < product.concerns.length; k++) {
    if (client.concerns.indexOf(product.concerns[k]) !== -1) return true;
  }
  return false;
}
