# GoMo launch kit

Ready-to-use text for the launch. Check the facts in [brackets] before sending.

---

## 1. Press release

**FOR IMMEDIATE RELEASE**

### Kolkata's Earthen Beauty launches GoMo Candles online: aromatherapy meets the Evil Eye

**Kolkata, [date] December 2026:** Earthen Beauty, a Kolkata home-fragrance studio founded by Nupur Sinha Jana, today launched **GoMo Candles** online at **gomo.earthenbeauty.in**. The brand brings together two things most Indian homes already love: calming fragrance, and the protective symbol of the Evil Eye (*nazar*).

The first collection includes the **Evil Eye Candle**, a two-wick candle in a wooden bowl; **Evil Eye Sachets**, a fragrant charm for wardrobes and cars; and a **Dutch Lavender Linen Mist** for pillows and linen. They are also available together as **The Complete GoMo Ritual**, and in value packs of three.

"People talk a lot about mental well-being, but there are very few simple, beautiful things you can actually hold in your hands," said **Nupur Sinha Jana, Founder of Earthen Beauty**. "GoMo is about small daily rituals: open the wardrobe, light a candle, mist your pillow, and give yourself a moment of peace."

Every GoMo product is handcrafted in Kolkata. Customers across India can order online with **free delivery on prepaid orders**, choose **Cash on Delivery**, track their order and cancel before it ships. The website also launches the **GoMo Journal**, with guides on candle care, the meaning of the Evil Eye, bedtime rituals and thoughtful gifting.

**About Earthen Beauty**
Earthen Beauty is a home-fragrance brand based in [Shyamnagar, North 24 Parganas], West Bengal, India. GoMo Candles is its first line of aromatherapy products inspired by the Evil Eye.

**Media contact**
[Name] · support@earthenbeauty.in · +91 82968 91802 · https://gomo.earthenbeauty.in

*Website designed and developed by BotB (botb.cloud).*

**Where to send it:** local Kolkata media (Telegraph Calcutta lifestyle desk, Times of India Kolkata), Indian D2C and startup newsletters, and free press-release sites such as PRLog or OpenPR. Attach 3 photos: the trio, the candle lit, and the founder.

---

## 2. Social media launch posts

**Instagram / Facebook (carousel: trio → candle → sachet → mist → website)**
> More than a candle. A moment of peace. 🕯️🧿
> GoMo is finally online: Evil Eye candles, wardrobe sachets and a lavender linen mist, handcrafted in Kolkata.
> ✨ Free delivery when you pay online · Cash on Delivery available
> 🛍️ Shop now: gomo.earthenbeauty.in (link in bio)
> #GoMoCandles #EvilEye #Nazar #AromatherapyIndia #HandmadeInKolkata #CandleLove #HomeDecorIndia #GiftIdeas

**Instagram Story (3 frames)**
1. "Something calm is coming… 🕯️" (candle being lit)
2. "GoMo is LIVE 🧿" (trio photo) + link sticker to the website
3. "Free delivery on prepaid orders" + poll: "Candle or linen mist first?"

**WhatsApp broadcast / status**
> Hi! 🌿 Our little dream is now online. GoMo Evil Eye candles, sachets and lavender linen mist, handmade in Kolkata, delivered across India. Free delivery when you pay online.
> 👉 gomo.earthenbeauty.in
> If you order, we'd love a review once it arrives. It means the world to a small team. 🧡

**LinkedIn (founder's post)**
> After months of pouring, testing and packing by hand, GoMo Candles is live. 🕯️
> The idea was simple: everyone talks about mental well-being, but very few simple products help you actually pause. GoMo combines aromatherapy with the Evil Eye, a symbol almost every Indian home knows, in small daily rituals: open the wardrobe, light a candle, mist your pillow.
> Handcrafted in Kolkata, shipped across India: gomo.earthenbeauty.in
> Thank you to everyone who supported us, and to BotB for building the website. #D2CIndia #MadeInIndia #Kolkata #SmallBusiness

---

## 3. Blog articles (done)

Four articles are live in the GoMo Journal (gomo.earthenbeauty.in/journal/). Share one each week on Instagram and WhatsApp.

---

## 4. Listings: do these yourself (each needs your login or a verification)

| Listing | Where | Notes |
|---|---|---|
| Google Search Console | search.google.com/search-console | Add `gomo.earthenbeauty.in`, verify (DNS TXT record), submit `https://gomo.earthenbeauty.in/sitemap.xml` |
| Bing Webmaster Tools | bing.com/webmasters | "Import from Google Search Console" does it in one click; then submit the sitemap |
| Google Business Profile | business.google.com | Category "Candle store" or "Home goods store"; add photos, website, WhatsApp; verify by postcard or phone |
| Bing Places | bingplaces.com | Can import from Google Business Profile |
| Justdial | justdial.com → Free Listing | Category: Candle Dealers / Gift Shops, Kolkata |
| ChatGPT / AI search | Make sure Bing is set up (ChatGPT search uses Bing); keep the About, FAQ and Journal pages factual | |

## 5. Google Tag Manager setup (GTM-TZQQX9Z2)

The website already sends these events to the data layer. In GTM, add:
1. **Google tag** with your GA4 Measurement ID (G-XXXXXXX), trigger: *All Pages* (Initialization).
2. **GA4 Event** tags using the event name from the data layer (`{{Event}}`) with "Send Ecommerce data: Data Layer", trigger: *Custom Event* matching `view_item|add_to_cart|begin_checkout|purchase`.
3. **Conversions:** a GA4 Event tag for `whatsapp_click`, `phone_click`, `email_click` (Custom Event trigger), then mark `purchase` and `whatsapp_click` as **key events** in GA4.
4. **Consent:** the site sets Google Consent Mode v2 (denied until the visitor presses "Sweet!"). In GTM, turn on "Consent overview" and leave the GA4 tags on built-in consent checks.
5. **Publish** the container. Test with GTM *Preview* on gomo.earthenbeauty.in.
