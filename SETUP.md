# STAR Awards — free voting website

This folder contains a mobile-friendly voting site, Supabase database setup and deployment instructions.

## What is included

- `index.html`, `styles.css`, `app.js`: public voting website.
- `config.js`: your Supabase project URL and public anon key.
- `database.sql`: tables, security policies, vote functions and the six starter nominees.
- `netlify.toml`: static hosting configuration.

## Before you start

You need free accounts at:
1. Supabase: https://supabase.com/
2. Netlify: https://www.netlify.com/

The site uses a Supabase database to store votes. It will not accept real votes until you complete the database setup and add your project credentials.

## Step 1 — Create the database

1. Sign in to Supabase and create a new project.
2. Choose a project name such as `star-awards`.
3. Save the database password somewhere safe.
4. When the project is ready, open **SQL Editor** in the left menu.
5. Choose **New query**.
6. Open the supplied `database.sql`, copy all its contents, paste them into the SQL Editor and click **Run**.
7. The script creates the category **Best Poet of the Year** and these sample nominees:
   - Leyley the Poet
   - Poet K2
   - Ajo Di Reality
   - Dut Jessino
   - Altor the Poet
   - Buay Franco

## Step 2 — Connect the website

1. In Supabase, open **Project Settings → API** (or **Data API / API Keys**, depending on the dashboard version).
2. Copy the Project URL.
3. Copy the `anon` / `publishable` public key. Do not copy the `service_role` or secret key.
4. Open `config.js` in a text editor.
5. Replace `YOUR_SUPABASE_PROJECT_URL` and `YOUR_SUPABASE_ANON_KEY` with your values. Keep the quotation marks.
6. Save the file.

Example format only:
```js
window.STAR_CONFIG = {
  supabaseUrl: "https://your-project-id.supabase.co",
  supabaseAnonKey: "your-public-anon-key"
};
```

## Step 3 — Test it on your computer

You can open `index.html` directly in a modern browser. If your browser blocks module loading from a local file, use a local static server or deploy to Netlify and test the public URL.

## Step 4 — Publish for free with Netlify

1. Sign in at https://app.netlify.com/.
2. Open **Add new site → Deploy manually** (or drag-and-drop deploy).
3. Drag the entire `star-awards-voting` folder into the deploy area. Do not upload only `index.html`; all files are needed.
4. Netlify will publish the site and give you a free address ending in `netlify.app`.
5. You can change the site name in **Site configuration → Change site name** to get a nicer address if that name is available.

## Step 5 — Manage nominees and see votes

For this starter version, use the Supabase dashboard:
- Open **Table Editor → star_nominees** to add nominees, change names, set `active` false to hide a nominee, or adjust `display_order`.
- Open **Table Editor → star_categories** to edit the category name, turn it on/off, or set `opens_at` and `closes_at` timestamps.
- Use the `get_star_vote_counts` function via the website's results area to display totals.
- Do not edit or delete rows in `star_votes` unless you intend to change the official results.

To add another category, insert a row in `star_categories` with a new UUID, then add nominees linked to that category. This first starter website is wired to the supplied first category; extra categories require a small front-end update.

## Important: what “one vote per phone/browser” means

This starter creates a random ID in the browser's local storage and the database enforces one vote per ID per category. That prevents ordinary repeat submissions from the same browser profile. It is **not** a guaranteed one-person-one-vote system: a person can bypass it by clearing site data, using private browsing, another browser or another device. For stronger controls, add verified email/phone login, CAPTCHA and rate limiting.

## Security notes

- The browser contains only the Supabase project URL and public anon/publishable key. That key is meant to be public; database Row Level Security and the SQL functions protect the vote data.
- Never put a Supabase `service_role` or secret key in `config.js` or any browser code.
- The vote table has no public select policy. Public vote totals are returned by a database function; individual voter tokens are not exposed by the website.
- The included setup is a practical starter, not a certified election system. For high-stakes awards, use verified identities and independent audit controls.

## Troubleshooting

- **“Could not load nominees”**: confirm `database.sql` ran successfully and the URL/key in `config.js` are correct.
- **No vote totals**: confirm all three SQL functions were created and granted to `anon`.
- **Voting already used**: the browser's local storage token has already voted. This is expected for one vote per browser.
- **Want to reset test votes?** Only do this before the real voting period. In Supabase SQL Editor run:
  ```sql
  delete from public.star_votes;
  ```
