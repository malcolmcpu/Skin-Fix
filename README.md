# SkinFix

SkinFix is a skincare web app that connects clients with a skincare provider they trust. Providers build a catalog of products they recommend. Clients answer a few questions about their skin and get a simple routine (cleanser, treatment, moisturizer and sunscreen) built only from their own provider's products. Once a provider reviews a client's skin details, the client can also see dermatology offices near their zip code.

[Visit SkinFix Here!](skinfix.onrender.com)

## Preview

![SkinFix Landing Page](public/SkinFix_screengrab_1.png)
![SkinFix Profile Choice](public/SkinFix_screengrab_2.png)
![SkinFix Log-In Page](public/SkinFix_screengrab_3.png)

## Features

**For clients**

- Sign up with your skin type, skin concerns, whether your skin is sensitive, your zip code, and the provider you want to follow
- Upload up to 3 photos of your skin (JPG or PNG, 5 MB each) during signup
- See a personalized four-step routine on your dashboard, built from your provider's products
- Edit your answers at any time from your profile
- Once your provider has reviewed your details, see dermatology offices within about 15 km of your zip code, with phone numbers

**For providers**

- Sign up with your name and business name
- Add products with a category, AM/PM usage, the skin types and concerns they target, a sensitive-skin flag, and notes
- Edit or delete any of your products
- View the clients linked to you
- Update a client's skin type and concerns, which marks them as reviewed

## How the routine is matched

For each step (cleanser, treatment, moisturizer, sunscreen), the app picks the first of the provider's products that passes these rules:

1. The product is in that category
2. If the client has sensitive skin, the product is marked sensitive-safe
3. The product is suited to the client's skin type
4. For treatments only, the product targets at least one of the client's concerns

If nothing matches a step, that step is left empty.

## Built with

- Node.js and Express
- MongoDB with Mongoose
- EJS templates
- Passport (local email and password login) with bcrypt-hashed passwords
- Multer and Cloudinary for photo uploads
- Tailwind CSS
- [Zippopotam.us](https://zippopotam.us) (zip code to coordinates) and [Geoapify Places](https://www.geoapify.com) (dermatology office search)

## Getting started

### Prerequisites

- [Node.js](https://nodejs.org) and npm
- A MongoDB database (a free [MongoDB Atlas](https://www.mongodb.com/atlas) cluster works)
- A free [Cloudinary](https://cloudinary.com) account for photo uploads
- A [Geoapify](https://www.geoapify.com) API key for the dermatology office lookup

### Installation

1. Clone the repo:

   ```bash
   git clone https://github.com/malcolmcpu/Skin-Fix.git
   cd Skin-Fix
   ```

2. Install dependencies:

   ```bash
   npm install
   ```

3. Create a `.env` file in the project root:

   ```
   MONGO_URL=your_mongodb_connection_string
   SESSION_SECRET=any_long_random_string
   CLOUD_NAME=your_cloudinary_cloud_name
   API_KEY=your_cloudinary_api_key
   API_SECRET=your_cloudinary_api_secret
   ```

   Put the database name in the connection string, for example `...mongodb.net/skincare?retryWrites=true&w=majority`.

4. Add your Geoapify API key in `app/grabDerms.js`, where the dermatology office request is built.

5. Start the server:

   ```bash
   npm start
   ```

6. Open [http://localhost:8800](http://localhost:8800). Set a `PORT` variable in `.env` to use a different port.

## Using the app

**As a provider**

1. Choose **I'm a Provider** on the sign-up page and create your account
2. Use **Add Product** to add the products you recommend. Pick at least one skin type for each. **Products** lists them so you can edit or delete
3. When clients choose you at signup, they appear on your **Home** dashboard
4. Open a client to review and update their skin type and concerns. Saving marks them as reviewed

**As a client**

1. Choose **I'm a Client** on the sign-up page, answer the skin questions, pick your provider, and optionally add photos
2. Your dashboard shows your routine, one product per step where a match exists
3. Edit your profile any time. Changing your answers means your provider needs to review them again before nearby dermatology offices show up
