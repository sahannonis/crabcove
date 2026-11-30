# Crab Cove website

Crab Cove restaurant and Thushara Art Gallery: a 3D walkthrough of the property, the menu, and the art collection, with a private admin area for adding paintings and dishes.

Everything is free: the files live in this GitHub repository, GitHub Pages hosts the site, and Sveltia CMS is the admin area. Every change you save in the admin area is saved to the repository, and the live site updates a minute or two later.

## What's in this folder

| Path | What it is |
| --- | --- |
| `index.html` | The site: walkthrough, menu, gallery and painting pages |
| `assets/` | The site's styles and code |
| `data/paintings.json` | All paintings (edited from the admin area) |
| `data/menu.json` | The menu (edited from the admin area) |
| `data/site.json` | Hours, address, phone and WhatsApp numbers (edited from the admin area) |
| `images/uploads/` | Photos you upload through the admin area |
| `admin/` | The admin area (`/admin/` on the live site) |
| `vendor/` | The 3D library (three.js r160), kept here so the site never depends on another server |

## Put it online (one time, about 5 minutes)

The site is hosted free on **GitHub Pages**, straight from this repository. No other service is needed.

### 1. Turn on GitHub Pages

1. Open the repository on GitHub and go to **Settings → Pages**.
2. Under **Build and deployment**, set **Source** to **Deploy from a branch**.
3. Set **Branch** to `main` and the folder to `/ (root)`, then click **Save**.
4. After a minute or two, the site is live at `https://sahannonis.github.io/crabcove/`.

### 2. Later: your own domain (like crabcove.lk)

1. Buy the domain. For `.lk` domains, that's through the LK Domain Registry or one of its resellers.
2. In the repository's **Settings → Pages → Custom domain**, type `crabcove.lk` and click **Save**.
3. At your domain's DNS settings, add these four **A** records for `@`: `185.199.108.153`, `185.199.109.153`, `185.199.110.153`, `185.199.111.153`. Add a **CNAME** record for `www` pointing to `sahannonis.github.io`.
4. Once GitHub shows the domain as working, tick **Enforce HTTPS**.
5. In `admin/config.yml`, change `site_url` and `display_url` to `https://crabcove.lk/`.

### 3. Make your admin key

The admin area signs in with a GitHub access token. It's like a password that can only edit this one repository.

1. On GitHub, go to **Settings → Developer settings → Personal access tokens → Fine-grained tokens → Generate new token**.
2. Name it `Crab Cove admin` and pick an expiry date (for example, one year).
3. Under **Repository access**, choose **Only select repositories** and pick **crabcove**.
4. Under **Permissions → Repository permissions**, set **Contents** to **Read and write**.
5. Click **Generate token** and copy it.

### 4. Sign in to the admin area

1. Open `https://sahannonis.github.io/crabcove/admin/` (or `https://crabcove.lk/admin/` once your domain is set up).
2. Choose **Sign In Using Access Token** and paste the token. The browser remembers it.

The **Sign In with GitHub** button needs a separate sign-in server, so use the token button.

## Day-to-day use

**Add a painting:** Admin → **Thushara Art Gallery → Paintings → Add painting**. Fill in the title, a short name for the link (like `lotus-at-sunset`), the photo, size, price and status, then **Save**.

**Choose what hangs in the kabana:** In each painting, set **Show in the kabana** to one of the 14 spots. Pick "Not in the kabana" to show it on the gallery page only. Each spot holds one painting, and a painting shrinks to fit its spot if it's too big.

| Spots | Where |
| --- | --- |
| 1–5 | Hanging from the back beam, left to right |
| 6–8 | Leaning along the back, left to right |
| 9 | The big one in front, on the bench |
| 10 | Leaning at the side, by the wash basin |
| 11–14 | On the posts |

**Mark a painting as sold:** Change **Status** to **Sold**. It stays in the gallery with a Sold label, and its enquiry button turns off.

**Edit the menu:** Admin → **Crab Cove → Menu**. Add sections and dishes, photos and prices. When the real menu is in, switch off **Show the "sample menu" note**.

**Hours, address and contact numbers:** Admin → **Crab Cove → Contact details and hours**. Add the artist's WhatsApp number so the **Enquire to buy** buttons open a WhatsApp chat with the painting's name and link. Add the restaurant's WhatsApp number to show a **Reserve a table** button on the menu.

**Remove the samples:** The paintings and dishes in the site now are samples. Delete them in the admin area as you add the real ones.

## Photo tips

- **Paintings:** Shoot straight on, in soft daylight, with no glare. Crop to the edges of the canvas.
- **Dishes:** Shoot from slightly above, in daylight, with the plate filling most of the picture.
- Phone photos are fine. The admin area shrinks them and converts them to WebP when you upload them.

## Good to know

- **Free limits:** GitHub Pages is free for public repositories and handles normal restaurant traffic easily. Each save in the admin area starts a short rebuild of the site.
- **The repository is public:** Anyone can see the site's files, which is normal for a website. Never put passwords or tokens in any file.
- **Your token is a password:** Don't share it. If it expires or leaks, delete it on GitHub, make a new one, and sign in again.
- **Testing on your own computer:** Run `python3 -m http.server 8000` in this folder and open `http://localhost:8000`. Opening `index.html` directly from the folder won't work, because the site loads its data files.
