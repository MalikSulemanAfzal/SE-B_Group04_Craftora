# Craftora — Curated Pakistani Handicrafts Marketplace

**Craftora** is a responsive, client-side web application celebrating authentic Pakistani handicrafts, regional workshops, and independent artisans. Built with semantic **HTML5**, modular **CSS3**, and **Vanilla JavaScript (ES6+)**, the platform supports browsing artisanal collections, exploring regional maker profiles, managing wishlists and shopping bags in **PKR (`Rs.`)**, and placing simulated demo orders with persistent browser storage.

- **Live Website:** [https://maliksulemanafzal.github.io/SE-B_Group04_Craftora/](https://maliksulemanafzal.github.io/SE-B_Group04_Craftora/)
- **Repository:** [https://github.com/MalikSulemanAfzal/SE-B_Group04_Craftora](https://github.com/MalikSulemanAfzal/SE-B_Group04_Craftora)
- **Course / Section:** BS Software Engineering — Section B (Group 04), FAST-NUCES Islamabad

## Team Members (Group 04)

| Roll No. | Name | Primary Contributions |
| :--- | :--- | :--- |
| **26I-3073** | **Muhammad Suleman Afzal** *(Group Lead)* | Global Architecture, Shared Header/Footer Components, Storage Layer, Shopping Bag (`cart.html`), Checkout (`checkout.html`), Order Confirmation (`order-confirmation.html`), Customer Dashboard (`customer-dashboard.html`), Mobile Responsiveness & Integration |
| **26I-3071** | **Muhammad Abdullah Yousaf Khakwani** | Artisan Profiles (`artisan-profile.html`), Artisan Registration (`artisan-registration.html`), Artisan Dashboard (`artisan-dashboard.html`) |
| **26I-3072** | **Amna Ashraf** | Homepage (`index.html`), Product Details (`product-details.html`), Product Image Assets & Visual Documentation |
| **26I-3075** | **Takreem Malik** | Marketplace Catalog (`marketplace.html`), Artisan Directory (`artisan-directory.html`), Search & Filter Logic |
| **26I-3076** | **Muhammad Hassan Qureshi** | Categories Explorer (`categories.html`), Search Results (`search-results.html`), Wishlist (`wishlist.html`), Order History (`order-history.html`) |
| **26I-3077** | **Abdul Sami** | About Us (`about.html`), Help & Contact (`help.html`), Artisan Product Management (`product-management.html`) |

## Key Features

- **Curated Marketplace & Multi-Faceted Filtering:** Browse handcrafted items across regional crafts (Multani Blue Pottery, Ajrak & Swati Textiles, Chiniot Woodwork, Copperware, Leather Khussa, and Embroidery) with category, artisan, origin, price, and sorting controls.
- **Artisan Directory & Workshop Profiles:** Dedicated directory and detailed profiles showcasing Pakistani craft origins, workshop heritage, and featured pieces.
- **Wishlist & Bag Persistence (`localStorage`):** Save items to Wishlist or Bag with live header badge counters, quantity updates, and resilient JSON storage fallbacks.
- **PKR Checkout & Promo Engine:** Full checkout workflow in Pakistani Rupees (`Rs.`) featuring promo code support (`CRAFT10` for 10% off up to Rs. 1,500), automatic free standard shipping on orders of `Rs. 10,000+` (`Rs. 250` below threshold), express courier option (`Rs. 450`), and demo order receipts.
- **Customer & Artisan Dashboards:** Local profile management, order history tracking, artisan onboarding registration, and inventory/product management views.
- **Responsive Design:** Adaptive desktop and mobile layouts (`<= 768px`) with accessible navigation and clean card grids.

## Complete Directory Structure

- `index.html` — Main landing page
- `README.md` — Project documentation
- `antigravity-cli-log.txt` — CLI session log
- `antigravity-cli-log-26i3075txt.txt` — Member CLI log (26I-3075)
- `css/` — `tokens.css`, `global.css`, `components.css`, `style.css`, `home.css`, `marketplace.css`, `product-details.css`, `member-2-pages.css`, `member-4-pages.css`, `order-history.css`, `artisan-dashboard.css`, `artisan-registration.css`, `product-management.css`, `about.css`, `help.css`
- `js/` — `data.js`, `storage.js`, `utils.js`, `components.js`, `main.js`, `home.js`, `marketplace.js`, `product-details.js`, `member-2-pages.js`, `member-4-pages.js`, `order-history.js`, `artisan-dashboard.js`, `artisan-registration.js`, `product-management.js`, `about.js`, `help.js`
- `pages/` — `marketplace.html`, `product-details.html`, `categories.html`, `search-results.html`, `artisan-directory.html`, `artisan-profile.html`, `artisan-registration.html`, `artisan-dashboard.html`, `product-management.html`, `wishlist.html`, `cart.html`, `checkout.html`, `order-confirmation.html`, `order-history.html`, `customer-dashboard.html`, `about.html`, `help.html`
- `images/` — `hero-craft.png`, `story-workshop.png`, `craftora-packaging.png`, `artisan-a001.svg`–`artisan-a006.svg`, `product-p001.png`–`product-p012-v3.png`
- `docs/` — `26i-3072-Antigravity-Desktop-Evidence-2026-11-27.txt.txt` and `ai-logs/` (`26i-3071`, `26i-3072`, `26i-3073`, `26i-3076`, `26i3077 AI log`)

## How to Run Locally

1. Clone the repository: `git clone [https://github.com/MalikSulemanAfzal/SE-B_Group04_Craftora.git](https://github.com/MalikSulemanAfzal/SE-B_Group04_Craftora.git) && cd SE-B_Group04_Craftora`
2. Start a local server: `python3 -m http.server 8000`
3. Open `http://localhost:8000` in your browser.

## Academic & AI Usage Disclosure

- Fictional demo data is used for artisans (`A001`–`A006`), orders, and checkout simulation.
- Product/workshop visuals were generated using Google Gemini / Antigravity, and member AI logs are stored in `docs/ai-logs/`.
