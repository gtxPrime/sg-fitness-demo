# SG Fitness Gym, Agra

Demo website, member app and owner panel for SG Fitness Gym, DC Nand Plaza, Sadar Bazar.

Live: https://gtxprime.github.io/sg-fitness-demo/

- `index.html`: scroll story with a 3D dumbbell, barbell, kettlebell and neon ring (Three.js)
- `member.html`: check-in, workouts, classes, progress, renewals with payment proof
- `admin.html`: members, enquiries, payment approvals, expenses, WhatsApp settings, classes, prices

Demo only. Members, payments and prices are made up. Everything is saved in the visitor's own browser, and no real payment or message is ever sent. Some training photos are stock images from Pexels.

## Change the site

Pages, `css/` and the panel scripts in `js/` are edited directly. The 3D scene lives in `src/` and builds into `js/site.js`:

    npm install
    npx esbuild src/site.js --bundle --minify --format=iife --outfile=js/site.js

GitHub Pages publishes the root of `main`.
