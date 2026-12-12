export interface RouteSeoMeta {
  title: string;
  description: string;
  keywords?: string;
  image: string;
  imageAlt: string;
  type?: 'website' | 'article';
  canonicalPath?: string;
  noindex?: boolean;
  publishedAt?: string;
  authorName?: string;
  jsonLd?: Record<string, unknown> | Array<Record<string, unknown>>;
}

export const SITE_NAME = 'Oasis Resort Skardu';

const BASE_KEYWORDS =
  'Oasis Resort Skardu, Katpana Cold Desert resort, Skardu luxury huts, heated hotel rooms Skardu, hotels near Skardu airport, Gilgit-Baltistan resort booking';

export const DEFAULT_SEO: RouteSeoMeta = {
  title: 'Oasis Resort Skardu — Katpana Cold Desert Huts & Stays',
  description:
    'Book heated glass-fronted timber huts on Katpana Cold Desert, Skardu, 15 minutes from Skardu Airport. Complimentary breakfast, direct best rates, and desert safaris.',
  keywords:
    'Oasis Resort Skardu, Katpana Cold Desert resort, best resort in Skardu, heated huts Skardu winter, luxury cottages Katpana Skardu, glass huts Skardu',
  image: '/photos/cottages-wide.jpg',
  imageAlt: 'Glass-fronted timber huts at Oasis Resort Skardu facing the Katpana Cold Desert and Karakoram peaks',
  type: 'website',
};

const EXACT_ROUTE_SEO: Record<string, RouteSeoMeta> = {
  '/': DEFAULT_SEO,
  '/rooms': {
    title: 'Rooms & Heated Glass Desert Huts — Oasis Resort Skardu',
    description:
      'Compare nineteen heated glass-fronted timber huts, deluxe suites, and family cottages facing Katpana Cold Desert, Skardu. Breakfast included on all direct rates.',
    keywords:
      'Oasis Resort Skardu room rates, Katpana glass huts, heated hotel rooms Skardu, Skardu family cottages, deluxe hut Katpana desert, executive suite Skardu',
    image: '/photos/official/cottage.jpg',
    imageAlt: 'Timber desert hut interior and terrace doors at Oasis Resort Skardu',
  },
  '/stay': {
    title: 'Rooms & Heated Glass Desert Huts — Oasis Resort Skardu',
    description:
      'Compare Superior Twin, Deluxe Hut, Premium Hut, Executive Room, and Family Hut accommodations on Katpana Cold Desert in Skardu.',
    keywords:
      'stay in Katpana Skardu, heated cottages Skardu, Oasis Resort room types, luxury huts Skardu prices',
    image: '/photos/official/executive.jpg',
    imageAlt: 'Executive suite overlooking the Skardu desert valley at Oasis Resort',
    canonicalPath: '/rooms',
  },
  '/book': {
    title: 'Direct Room Booking & Availability — Oasis Resort Skardu',
    description:
      'Check live hut availability and reserve directly at Oasis Resort Skardu with complimentary breakfast, 48-hour free cancellation, and zero OTA commissions.',
    keywords:
      'Oasis Resort Skardu online booking, direct hotel booking Skardu, Katpana resort reservation, Skardu winter room booking, best rate guarantee Skardu',
    image: '/photos/official/desert-k2.jpg',
    imageAlt: 'Sunset over the Katpana desert dunes behind Oasis Resort Skardu',
  },
  '/confirmed': {
    title: 'Booking Confirmation — Oasis Resort Skardu',
    description:
      'View your confirmed Oasis Resort Skardu reservation details, nightly breakdown, and direct bank or Easypaisa settlement instructions.',
    image: '/photos/cottages-row.jpg',
    imageAlt: 'Row of desert huts at Oasis Resort Skardu',
    noindex: true,
  },
  '/booking': {
    title: 'Find & Manage Your Booking — Oasis Resort Skardu',
    description:
      'Look up your Oasis Resort Skardu reservation folio, upload payment confirmation, or review your completed stay.',
    image: '/photos/official/rooms-row.jpg',
    imageAlt: 'Walkway along the heated desert huts at Oasis Resort Skardu',
    noindex: true,
  },
  '/login': {
    title: 'Guest Stay Portal — Oasis Resort Skardu',
    description:
      'Sign in with your booking number and phone to manage your in-house stay, dining charges, and resort requests.',
    image: '/photos/deluxe-day.jpg',
    imageAlt: 'Morning light inside a Deluxe Hut at Oasis Resort Skardu',
    noindex: true,
  },
  '/order': {
    title: 'In-Room Dining & Skardu Kitchen Menu — Oasis Resort Skardu',
    description:
      'Order fresh Pakistani karahi, grilled Skardu river trout, breakfast trays, and Kashmiri chai straight from the Oasis kitchen to your desert hut.',
    keywords:
      'Oasis Resort Skardu food menu, in-room dining Skardu, Skardu river trout restaurant, Katpana desert dining, Pakistani food Katpana Skardu',
    image: '/photos/breakfast.jpg',
    imageAlt: 'Warm breakfast tray served at Oasis Resort Skardu',
  },
  '/dining': {
    title: 'Kitchen, Balti Dining & Outdoor Table — Oasis Resort Skardu',
    description:
      'Complimentary morning breakfast, open-air cafe dining, grilled Skardu trout, karahi, and evening dinner beside the Katpana bonfire.',
    keywords:
      'restaurants in Katpana Skardu, Balti cuisine Skardu, bonfire dinner Katpana desert, Skardu resort breakfast included, Oasis kitchen Skardu',
    image: '/photos/cafe.jpg',
    imageAlt: 'Outdoor cafe and dining seating at Oasis Resort Skardu',
  },
  '/facilities': {
    title: 'Resort Facilities & Winter Comforts — Oasis Resort Skardu',
    description:
      'Heated desert huts and washrooms, continuous hot water, private dune balconies, high-speed Wi-Fi, on-site restaurant, and Skardu Airport transfers.',
    keywords:
      'winter heated hotel Skardu, hotels with central heating Skardu, Skardu airport pickup hotel, WiFi resort Katpana, Oasis Resort facilities',
    image: '/photos/official/resort-landscape.jpg',
    imageAlt: 'Full Oasis Resort grounds across the Katpana Cold Desert valley',
  },
  '/activities': {
    title: 'Katpana Desert Safari, Sandboarding & Activities — Oasis Resort Skardu',
    description:
      'Book 4x4 Katpana Cold Desert jeep safaris, morning sandboarding, open-air cinema, evening bonfires, and Shangrila Lake day trips directly from your hut.',
    keywords:
      'Katpana Cold Desert jeep safari, sandboarding Katpana Skardu, things to do in Skardu, Katpana desert bonfire, stargazing Skardu',
    image: '/photos/official/jeep-safari.jpg',
    imageAlt: 'Desert jeep safari departing from Oasis Resort Skardu',
  },
  '/experiences': {
    title: 'Katpana Desert Experiences & Excursions — Oasis Resort Skardu',
    description:
      'Curated Skardu afternoons and starlit evenings: dune bonfires, breakfast tray at the hut, 4x4 desert trails, and Lower Kachura excursions.',
    keywords:
      'Skardu desert experiences, Katpana bonfire evening, Lower Kachura excursion, honeymoon experiences Skardu, winter activities Katpana',
    image: '/photos/bonfire-fire.jpg',
    imageAlt: 'Evening bonfire glowing on the Katpana sand at Oasis Resort Skardu',
  },
  '/offers': {
    title: 'Winter Deals, 3-Night Airport Transfer & Direct Offers — Oasis Resort',
    description:
      'Save with direct booking offers at Oasis Resort Skardu: heated winter dune rates, complimentary Skardu Airport round-trip transfers on 3+ nights, and weekend stays.',
    keywords:
      'Skardu hotel deals, Oasis Resort winter package, free Skardu airport transfer hotel, Skardu honeymoon package, direct hotel discount Skardu',
    image: '/photos/winter-huts.jpg',
    imageAlt: 'Winter snow ridge behind the heated red-roofed huts at Oasis Resort Skardu',
  },
  '/around': {
    title: 'Katpana Cold Desert & Places Near Skardu Airport — Travel Guide',
    description:
      'Explore Katpana Cold Desert right outside your hut, Shangrila Lake (Lower Kachura), and Skardu valley attractions 15 minutes from Skardu Airport.',
    keywords:
      'Katpana Cold Desert travel guide, places to visit near Skardu airport, Shangrila Lake distance from Katpana, Skardu sightseeing guide',
    image: '/photos/shangrila-lake.jpg',
    imageAlt: 'Shangrila Lake in Lower Kachura Valley near Skardu',
  },
  '/blog': {
    title: 'Katpana Journal, Skardu Travel Tips & Guest Stories — Oasis Resort',
    description:
      'Read winter Skardu travel guides, Katpana Cold Desert architecture notes, kitchen stories, and verified guest journals from Oasis Resort Skardu.',
    keywords:
      'Skardu winter travel blog, Katpana Cold Desert weather guide, Skardu trip stories, Oasis Resort Skardu reviews blog',
    image: '/photos/cottages-snow.jpg',
    imageAlt: 'Snow-dusted red roofs along the Katpana dune at Oasis Resort Skardu',
    type: 'article',
  },
  '/journal': {
    title: 'Katpana Journal, Skardu Travel Tips & Guest Stories — Oasis Resort',
    description:
      'Notes from Oasis Resort Skardu on winter mornings, desert architecture, and life along the Karakoram dunes.',
    image: '/photos/cottages-snow.jpg',
    imageAlt: 'Snow-dusted red roofs along the Katpana dune at Oasis Resort Skardu',
    type: 'article',
    canonicalPath: '/blog',
  },
  '/gallery': {
    title: 'Resort Photo Gallery: Huts, Snow & Dunes — Oasis Resort Skardu',
    description:
      'Explore photos of glass-fronted Katpana huts, Karakoram snow peaks, carved timber room interiors, desert bonfires, and stargazing skies.',
    keywords:
      'Oasis Resort Skardu photos, Katpana Cold Desert huts pictures, Skardu resort snow photos, glass huts Katpana images',
    image: '/photos/official/aerial.jpg',
    imageAlt: 'Aerial view of Oasis Resort Skardu on the Katpana Cold Desert',
  },
  '/about': {
    title: 'About Oasis Resort Skardu — 165 Kanals on Katpana Cold Desert',
    description:
      'Discover nineteen heated glass-and-stone huts across 165 kanals at the edge of Katpana Cold Desert, just 15 minutes from Skardu International Airport.',
    keywords:
      'about Oasis Resort Skardu, 165 kanals Katpana resort, luxury wooden huts Skardu, resort near Skardu airport',
    image: '/photos/official/view-from-resort.jpg',
    imageAlt: 'Karakoram mountain ridge view from Oasis Resort Skardu',
  },
  '/reviews': {
    title: 'Verified Guest Reviews & Ratings — Oasis Resort Skardu',
    description:
      'Read verified reviews from families, couples, and winter travelers who stayed in our heated Katpana desert huts in Skardu.',
    keywords:
      'Oasis Resort Skardu reviews, Katpana resort guest ratings, best family resort Skardu reviews, Skardu winter hotel review',
    image: '/photos/executive-room.jpg',
    imageAlt: 'Executive hut interior overlooking Skardu valley at Oasis Resort',
  },
  '/events': {
    title: 'Bonfire Nights, Winter Stays & Desert Cinema — Oasis Resort Skardu',
    description:
      'Dune bonfire evenings, cozy heated winter desert stays, and open-air mountain cinema under clear Karakoram night skies at Oasis Resort Skardu.',
    keywords:
      'Katpana bonfire night, outdoor cinema Skardu, winter events Katpana Cold Desert, private celebrations Skardu resort',
    image: '/photos/night-grounds.jpg',
    imageAlt: 'Oasis Resort Skardu lit softly at night on the Katpana desert',
  },
  '/virtual-tour': {
    title: 'Virtual Tour: Inside the Desert Huts — Oasis Resort Skardu',
    description:
      'Walk the grounds of Oasis Resort Skardu online: explore hut arrival, carved interiors, morning breakfast trays, and evenings on the Katpana dune.',
    keywords:
      'Oasis Resort Skardu virtual tour, Katpana hut room tour, glass desert chalet interior Skardu',
    image: '/photos/official/stargazer-balcony.jpg',
    imageAlt: 'Private balcony overlooking the desert dunes at Oasis Resort Skardu',
  },
  '/directions': {
    title: 'Directions & Skardu Airport Transfer — Oasis Resort Katpana',
    description:
      'Located 15 minutes from Skardu Airport at Cold Desert Katpana 16100. Check map coordinates and complimentary 3-night airport pickup details.',
    keywords:
      'Oasis Resort Skardu directions, Katpana Cold Desert map, distance from Skardu Airport to Katpana, Skardu airport hotel pickup',
    image: '/photos/cottages-cloud.jpg',
    imageAlt: 'Oasis Resort huts along the Katpana desert road beneath clouds',
  },
  '/visit': {
    title: 'Plan Your Visit, Check-In & Policies — Oasis Resort Skardu',
    description:
      'Check-in at 2:00 PM, checkout at 12:00 PM, 48-hour free cancellation, map coordinates, and front-desk contacts for Oasis Resort Skardu.',
    keywords:
      'Oasis Resort Skardu check in time, Katpana hotel policies, Skardu resort contact details, family policy Skardu hotel',
    image: '/photos/cottages-panorama.jpg',
    imageAlt: 'Panoramic row of heated huts at Oasis Resort Skardu',
  },
  '/faq': {
    title: 'Skardu & Katpana Travel FAQ — Heating, Flights & Payments',
    description:
      'Answers on winter hut heating, Skardu airport pickup, Easypaisa and bank transfers, in-room dining, step-free Room 101, and Wi-Fi at Oasis Resort.',
    keywords:
      'Skardu winter heating hotel FAQ, Katpana Cold Desert FAQ, Oasis Resort payment methods, airport pickup Skardu hotel',
    image: '/photos/deluxe-nook.jpg',
    imageAlt: 'Quiet valley-view window lounge inside Oasis Resort Skardu',
  },
  '/contact': {
    title: 'Contact Reservations & WhatsApp Desk — Oasis Resort Skardu',
    description:
      'Call +92-344-5537788, message WhatsApp, or email oasisresortskardu@gmail.com for room reservations, Skardu flight transfers, and group enquiries.',
    keywords:
      'Oasis Resort Skardu phone number, Oasis Resort WhatsApp booking, Katpana resort contact, Skardu hotel reservation desk',
    image: '/photos/cottages-wide.jpg',
    imageAlt: 'Oasis Resort Skardu facing the Katpana Cold Desert',
  },
  '/wellness': {
    title: 'Heated Winter Sleep & Mountain Stillness — Oasis Resort Skardu',
    description:
      'Heated rooms and washrooms, blackout valley curtains, hot running water, and silent desert views designed for restful high-altitude sleep.',
    keywords:
      'warm hotel in Skardu winter, peaceful retreat Katpana, wellness stay Skardu, quiet desert huts Pakistan',
    image: '/photos/room-window-chairs.jpg',
    imageAlt: 'Armchairs beside a sunlit valley window at Oasis Resort Skardu',
  },
  '/weddings': {
    title: 'Intimate Desert Weddings & Family Retreats — Oasis Resort Skardu',
    description:
      'Reserve private desert huts together with custom kitchen dining and dune bonfires for intimate family weddings and retreats in Skardu.',
    keywords:
      'destination wedding Skardu, Katpana desert event venue, family group booking Skardu resort',
    image: '/photos/bonfire.jpg',
    imageAlt: 'Evening lights between the huts for intimate gatherings at Oasis Resort Skardu',
  },
  '/meetings': {
    title: 'Executive Offsites & Team Retreats in Skardu — Oasis Resort',
    description:
      'Host a focused executive offsite on Katpana Cold Desert with reliable Wi-Fi, quiet valley-view lounges, and unified meal billing.',
    keywords:
      'corporate retreat Skardu, executive offsite Gilgit-Baltistan, team retreat Katpana resort',
    image: '/photos/room-lounge.jpg',
    imageAlt: 'Warm wooden lounge and kilim seating inside Oasis Resort Skardu',
  },
  '/gifts': {
    title: 'Gift a Desert Stay in Skardu — Oasis Resort Gift Stays',
    description:
      'Arrange a custom stay voucher for honeymooners, friends, or family at Oasis Resort Skardu prepared directly by our reservations desk.',
    keywords:
      'gift stay Skardu hotel, Skardu honeymoon voucher, Oasis Resort gift certificate',
    image: '/photos/view-from-bed.jpg',
    imageAlt: 'View of the Katpana snow dunes from bed at Oasis Resort Skardu',
  },
  '/circle': {
    title: 'Courtyard Circle & Seasonal Skardu Updates — Oasis Resort',
    description:
      'Keep your preferences on file with Oasis Resort Skardu for winter opening rates, direct stay updates, and personalized return hospitality.',
    keywords:
      'Oasis Resort loyalty, Courtyard Circle Skardu, Oasis Resort newsletter',
    image: '/photos/stargazing.jpg',
    imageAlt: 'Night sky and stars above Oasis Resort Skardu',
  },
  '/careers': {
    title: 'Hospitality Careers in Skardu — Oasis Resort Skardu',
    description:
      'Apply for front desk, housekeeping, guest service, and culinary positions at Oasis Resort on Katpana Cold Desert, Skardu.',
    image: '/photos/cottages-row.jpg',
    imageAlt: 'Timber huts and grounds at Oasis Resort Skardu',
  },
  '/press': {
    title: 'Press, Media Kit & Photography — Oasis Resort Skardu',
    description:
      'Official fact sheet, 165-kanal desert property details, and media photography enquiries for Oasis Resort Skardu.',
    image: '/photos/official/aerial.jpg',
    imageAlt: 'Aerial view of Oasis Resort Skardu',
  },
  '/partners': {
    title: 'Skardu Drivers, Tour Operators & Partners — Oasis Resort',
    description:
      'Partner with Oasis Resort Skardu for local airport transfers, 4x4 safari logistics, and Upper/Lower Kachura desert excursions.',
    image: '/photos/evening-jeep.jpg',
    imageAlt: 'Evening safari jeep parked beside huts at Oasis Resort Skardu',
  },
  '/sitemap': {
    title: 'Site Directory — Oasis Resort Skardu',
    description:
      'Complete directory of rooms, direct booking, dining, experiences, travel guides, and policies at Oasis Resort Skardu.',
    image: '/photos/cottages-wide.jpg',
    imageAlt: 'Oasis Resort Skardu grounds overview',
  },
};

const DETAIL_SEO: Record<string, RouteSeoMeta> = {
  '/around/katpana': {
    title: 'Katpana Cold Desert: Stay Right on the Dunes — Oasis Resort Skardu',
    description:
      'Step straight from your heated glass hut onto the world’s highest cold desert dunes in Katpana, Skardu, 15 minutes from the airport.',
    keywords: 'Katpana Cold Desert Skardu, highest cold desert in the world, stay at Katpana dunes, Katpana snow desert',
    image: '/photos/cottages-wide.jpg',
    imageAlt: 'Glass huts right beside the Katpana dunes at Oasis Resort Skardu',
    type: 'article',
  },
  '/around/shangrila': {
    title: 'Shangrila Lake (Lower Kachura) Day Trip — Oasis Resort Skardu',
    description:
      'Plan a Lower Kachura & Shangrila Lake excursion from Katpana with private resort jeep coordination and evening return before the bonfire.',
    keywords: 'Shangrila Lake Skardu day trip, Lower Kachura from Katpana, hotel near Shangrila Skardu',
    image: '/photos/shangrila-lake.jpg',
    imageAlt: 'Lower Kachura Shangrila Lake near Skardu',
    type: 'article',
  },
  '/around/airport-road': {
    title: '15 Minutes from Skardu Airport — Smooth Desert Arrival',
    description:
      'Direct airport transfer guide from Skardu International Airport to Oasis Resort at Katpana Cold Desert — complimentary on 3+ night stays.',
    keywords: 'Skardu airport to Katpana distance, hotel near Skardu airport, Skardu flight arrival pickup',
    image: '/photos/cottages-row.jpg',
    imageAlt: 'Row of huts near Katpana road at Oasis Resort Skardu',
    type: 'article',
  },
  '/around/after-dark': {
    title: 'Stargazing & Desert Nights at Katpana — Oasis Resort Skardu',
    description:
      'Experience clear Karakoram night skies, lantern-lit hut pathways, and fireside evenings on the Katpana sand without leaving the grounds.',
    keywords: 'stargazing Katpana Skardu, Skardu desert night sky, bonfire on Katpana sand',
    image: '/photos/night-grounds.jpg',
    imageAlt: 'Illuminated desert huts at night at Oasis Resort Skardu',
    type: 'article',
  },
  '/experiences/breakfast': {
    title: 'Complimentary Breakfast at Your Desert Hut — Oasis Resort Skardu',
    description:
      'Hot eggs, toast, Kashmiri tea, and jam included with every stay — served in our dining house or on a tray at your hut.',
    keywords: 'breakfast included Skardu hotel, Oasis Resort breakfast tray, Katpana morning dining',
    image: '/photos/breakfast.jpg',
    imageAlt: 'Warm breakfast tray served at Oasis Resort Skardu',
    type: 'article',
  },
  '/experiences/jeep-safari': {
    title: 'Katpana 4x4 Jeep Safari & Sandboarding — Oasis Resort Skardu',
    description:
      'Book a desert 4x4 jeep safari departing straight from your hut door, with sandboards kept at reception for crisp morning dunes.',
    keywords: 'Katpana desert jeep safari, sandboarding Skardu, 4x4 safari Katpana dunes',
    image: '/photos/evening-jeep.jpg',
    imageAlt: '4x4 safari jeep at Oasis Resort Skardu',
    type: 'article',
  },
  '/experiences/bonfire': {
    title: 'Evening Bonfire on the Katpana Sand — Oasis Resort Skardu',
    description:
      'Tell the front desk by 6 PM to arrange fireside seating and outdoor dinner right on the Katpana Cold Desert dune.',
    keywords: 'Katpana desert bonfire, Skardu evening bonfire resort, outdoor dining Katpana',
    image: '/photos/bonfire.jpg',
    imageAlt: 'Warm evening bonfire at Oasis Resort Skardu',
    type: 'article',
  },
  '/experiences/shangrila-day': {
    title: 'Private Shangrila & Kachura Excursion — Oasis Resort Skardu',
    description:
      'Dedicated jeep and driver from Oasis Resort for a scenic day at Lower Kachura Lake with return timed before dusk.',
    keywords: 'Shangrila excursion from Oasis Resort, Skardu day tour car, Lower Kachura day trip',
    image: '/photos/shangrila-lake.jpg',
    imageAlt: 'Shangrila Lake excursion from Oasis Resort Skardu',
    type: 'article',
  },
  '/offers/winter-stay': {
    title: 'Winter on the Dune Offer — Heated Huts in Skardu',
    description:
      'Book direct winter rates for pre-heated glass huts surrounded by snow-covered Katpana dunes with complimentary breakfast included.',
    keywords: 'Skardu winter hotel offer, heated rooms Skardu winter discount, snow season Katpana stay',
    image: '/photos/cottages-panorama.jpg',
    imageAlt: 'Winter huts in snow at Oasis Resort Skardu',
    type: 'article',
  },
  '/offers/three-nights': {
    title: '3 Nights + Free Skardu Airport Pickup — Oasis Resort Skardu',
    description:
      'Stay three nights or longer at Oasis Resort Skardu and receive complimentary two-way Skardu International Airport car transfers.',
    keywords: 'free airport pickup Skardu hotel, 3 night Skardu resort package, Skardu airport transfer offer',
    image: '/photos/cottages-row.jpg',
    imageAlt: 'Row of heated huts at Oasis Resort Skardu',
    type: 'article',
  },
  '/offers/executive-hut': {
    title: 'Executive Valley-Window Suite Offer — Oasis Resort Skardu',
    description:
      'Spacious valley-window executive suite with carved woodwork, complimentary breakfast, and late 2 PM checkout request privilege.',
    keywords: 'executive room Skardu resort, luxury suite Katpana desert, late checkout Skardu hotel',
    image: '/photos/executive-room.jpg',
    imageAlt: 'Executive suite at Oasis Resort Skardu',
    type: 'article',
  },
  '/offers/long-weekend': {
    title: 'Friday to Monday Skardu Desert Escape — Oasis Resort',
    description:
      'Extend your Skardu weekend across the Katpana dunes with complimentary Sunday dinner from our kitchen for direct bookings.',
    keywords: 'Skardu weekend package, Islamabad to Skardu weekend trip stay, Katpana long weekend deal',
    image: '/photos/deluxe-night.jpg',
    imageAlt: 'Warm Deluxe Hut after dusk at Oasis Resort Skardu',
    type: 'article',
  },
  '/dining/breakfast': {
    title: 'Morning Breakfast Service — Oasis Resort Skardu Kitchen',
    description:
      'Included in every direct room stay: freshly cooked eggs, toast, preserves, and hot tea served in-room or at the dining house.',
    keywords: 'Oasis Resort breakfast, Skardu hotel complimentary breakfast',
    image: '/photos/breakfast.jpg',
    imageAlt: 'Oasis Resort Skardu breakfast service',
    type: 'article',
  },
  '/dining/evening-table': {
    title: 'Dinner on the Sand — Fresh Karahi & Skardu Trout',
    description:
      'Freshly prepared chicken karahi, daal, grilled valley trout, and warm drinks served outdoors beside the bonfire when calm.',
    keywords: 'dinner at Katpana desert, Skardu grilled trout, karahi Skardu resort',
    image: '/photos/bonfire.jpg',
    imageAlt: 'Evening dining beside the desert bonfire at Oasis Resort Skardu',
    type: 'article',
  },
  '/dining/room-service': {
    title: 'In-Room Dining Tray Until 11 PM — Oasis Resort Skardu',
    description:
      'Order hot dishes straight from the Oasis kitchen to your desert hut until 11 PM with unified room-folio billing.',
    keywords: 'room service Skardu resort, order food to room Katpana, in-room dining Oasis Skardu',
    image: '/photos/deluxe-nook.jpg',
    imageAlt: 'Cozy window lounge for in-room dining at Oasis Resort Skardu',
    type: 'article',
  },
  '/blog/the-huts': {
    title: 'Red Roofs on the Snow: Architecture of Oasis Resort Skardu',
    description:
      'Inside the 19 glass-fronted timber huts set across 165 kanals on the Katpana Cold Desert, built for winter warmth and Karakoram views.',
    keywords: 'Oasis Resort Skardu architecture, glass huts Katpana winter, 165 kanals Skardu resort',
    image: '/photos/cottages-wide.jpg',
    imageAlt: 'Glass-fronted huts with red roofs on the snow at Katpana Cold Desert',
    type: 'article',
  },
  '/blog/what-we-cook': {
    title: 'What Arrives on the Tray — Inside the Oasis Kitchen',
    description:
      'How our high-altitude kitchen in Katpana prepares complimentary breakfast trays and fresh evening karahi, daal, and river trout.',
    keywords: 'Oasis Resort Skardu food, high altitude dining Skardu, breakfast tray Katpana',
    image: '/photos/breakfast.jpg',
    imageAlt: 'Fresh breakfast tray served at Oasis Resort Skardu',
    type: 'article',
  },
  '/blog/booking-direct': {
    title: 'Why Direct Booking Keeps the Best Rate at Oasis Resort Skardu',
    description:
      'Zero OTA commissions, real-time room inventory, complimentary breakfast, and our public best-rate match guarantee on oasisresortskardu.com.',
    keywords: 'book direct Oasis Resort Skardu, best rate guarantee Skardu hotel, avoid OTA fees Skardu',
    image: '/photos/cottages-cloud.jpg',
    imageAlt: 'Timber huts facing Katpana dunes at Oasis Resort Skardu',
    type: 'article',
  },
};

export const STATIC_SITEMAP_PAGES: Array<{ path: string; changefreq: 'daily' | 'weekly' | 'monthly'; priority: string }> = [
  { path: '/', changefreq: 'daily', priority: '1.0' },
  { path: '/rooms', changefreq: 'daily', priority: '0.95' },
  { path: '/book', changefreq: 'daily', priority: '0.95' },
  { path: '/offers', changefreq: 'weekly', priority: '0.90' },
  { path: '/facilities', changefreq: 'weekly', priority: '0.85' },
  { path: '/activities', changefreq: 'weekly', priority: '0.85' },
  { path: '/experiences', changefreq: 'weekly', priority: '0.85' },
  { path: '/dining', changefreq: 'weekly', priority: '0.85' },
  { path: '/order', changefreq: 'weekly', priority: '0.75' },
  { path: '/around', changefreq: 'weekly', priority: '0.85' },
  { path: '/blog', changefreq: 'daily', priority: '0.85' },
  { path: '/gallery', changefreq: 'monthly', priority: '0.75' },
  { path: '/about', changefreq: 'monthly', priority: '0.80' },
  { path: '/reviews', changefreq: 'weekly', priority: '0.80' },
  { path: '/events', changefreq: 'weekly', priority: '0.75' },
  { path: '/virtual-tour', changefreq: 'monthly', priority: '0.75' },
  { path: '/directions', changefreq: 'monthly', priority: '0.85' },
  { path: '/visit', changefreq: 'monthly', priority: '0.75' },
  { path: '/faq', changefreq: 'monthly', priority: '0.85' },
  { path: '/contact', changefreq: 'monthly', priority: '0.80' },
  { path: '/wellness', changefreq: 'monthly', priority: '0.70' },
  { path: '/weddings', changefreq: 'monthly', priority: '0.65' },
  { path: '/meetings', changefreq: 'monthly', priority: '0.65' },
  { path: '/gifts', changefreq: 'monthly', priority: '0.65' },
  { path: '/circle', changefreq: 'monthly', priority: '0.60' },
  { path: '/careers', changefreq: 'monthly', priority: '0.50' },
  { path: '/press', changefreq: 'monthly', priority: '0.50' },
  { path: '/partners', changefreq: 'monthly', priority: '0.55' },
  { path: '/sitemap', changefreq: 'monthly', priority: '0.45' },
  ...Object.keys(DETAIL_SEO).map((path) => ({
    path,
    changefreq: 'weekly' as const,
    priority: path.startsWith('/blog/') || path.startsWith('/around/') ? '0.80' : '0.75',
  })),
];

const SEGMENT_LABELS: Record<string, string> = {
  rooms: 'Rooms & Huts',
  stay: 'Rooms & Huts',
  book: 'Book Direct',
  order: 'In-Room Dining',
  dining: 'Kitchen & Dining',
  facilities: 'Facilities',
  activities: 'Activities',
  experiences: 'Experiences',
  offers: 'Direct Offers',
  around: 'Around Skardu',
  blog: 'Journal & Blog',
  journal: 'Journal & Blog',
  gallery: 'Gallery',
  about: 'About Oasis',
  reviews: 'Guest Reviews',
  events: 'Events',
  'virtual-tour': 'Virtual Tour',
  directions: 'Directions & Map',
  visit: 'Visit & Policies',
  faq: 'Travel FAQ',
  contact: 'Contact Desk',
  wellness: 'Warmth & Sleep',
  weddings: 'Weddings & Gatherings',
  meetings: 'Team Retreats',
  gifts: 'Gift Stays',
  circle: 'Courtyard Circle',
  careers: 'Careers',
  press: 'Press',
  partners: 'Partners',
  legal: 'Resort Policy',
  sitemap: 'Site Directory',
};

export function resolveRouteSeo(pathname: string): RouteSeoMeta {
  const clean = pathname === '/' ? '/' : pathname.replace(/\/+$/, '');
  if (EXACT_ROUTE_SEO[clean]) return EXACT_ROUTE_SEO[clean];
  if (DETAIL_SEO[clean]) return DETAIL_SEO[clean];

  const prefix = `/${clean.split('/').filter(Boolean)[0] || ''}`;
  if (prefix === '/legal' || prefix === '/privacy' || prefix === '/terms' || prefix === '/refund-policy') {
    return {
      title: 'Guest Policies & Terms — Oasis Resort Skardu',
      description: 'Booking terms, privacy notice, 48-hour cancellation window, and direct-rate guarantee for Oasis Resort Skardu.',
      keywords: 'Oasis Resort Skardu policies, cancellation policy Skardu hotel, best rate guarantee',
      image: '/photos/cottages-wide.jpg',
      imageAlt: 'Oasis Resort Skardu on the Katpana Cold Desert',
    };
  }
  if (EXACT_ROUTE_SEO[prefix]) return { ...EXACT_ROUTE_SEO[prefix], type: 'article' };
  return DEFAULT_SEO;
}

export function buildBreadcrumbJsonLd(cleanPath: string, origin: string, leafTitle?: string): Record<string, unknown> | null {
  if (!cleanPath || cleanPath === '/' || cleanPath.startsWith('/admin')) return null;
  const segments = cleanPath.split('/').filter(Boolean);
  if (!segments.length) return null;

  const normalizedFirst = segments[0] === 'stay' ? 'rooms' : segments[0] === 'journal' ? 'blog' : segments[0];
  const itemListElement: Array<Record<string, unknown>> = [
    {
      '@type': 'ListItem',
      position: 1,
      name: 'Home',
      item: `${origin}/`,
    },
  ];

  const firstPath = `/${normalizedFirst}`;
  const firstName = SEGMENT_LABELS[normalizedFirst] || normalizedFirst.replace(/-/g, ' ');
  itemListElement.push({
    '@type': 'ListItem',
    position: 2,
    name: segments.length === 1 && leafTitle ? leafTitle : firstName,
    item: `${origin}${firstPath}`,
  });

  if (segments.length > 1) {
    const cleanLeaf = leafTitle
      ? leafTitle.replace(/\s*[—–-]\s*Oasis Resort.*$/i, '').trim()
      : segments[1].replace(/-/g, ' ');
    itemListElement.push({
      '@type': 'ListItem',
      position: 3,
      name: cleanLeaf,
      item: `${origin}${cleanPath}`,
    });
  }

  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement,
  };
}

const FAQ_JSON_LD_ITEMS: Array<[string, string]> = [
  ['Where is Oasis Resort Skardu located?', 'Cold desert, Katpana, Skardu 16100, Gilgit-Baltistan. About 15 minutes from Skardu International Airport, the row of red-roofed heated huts right on the Katpana desert edge.'],
  ['Is Skardu airport pick-up included?', 'Yes, on stays of three nights or more, two-way Skardu Airport car transfer is included for guests on the booking. Shorter stays of one or two nights can request an airport car for a fee.'],
  ['Are the huts heated in winter?', 'Yes. All 19 glass-fronted desert huts and washrooms are pre-heated before arrival with continuous hot running water throughout the winter snow season.'],
  ['What time is check-in and check-out?', 'Check-in is from 2:00 PM and check-out is by 12:00 PM. Late check-out until 2:00 PM is available upon request depending on next-day availability.'],
  ['Is breakfast included in the room rate?', 'Yes. Complimentary breakfast (eggs, toast, tea, and jam) is included in every direct room booking, served in the dining room or delivered on a tray to your hut.'],
  ['How can guests pay for a booking?', 'We accept cash, bank transfer, JazzCash, and Easypaisa at the desk, or direct deposit via bank transfer and Easypaisa with online payment proof upload.'],
  ['What is the cancellation policy at Oasis Resort Skardu?', 'Cancellation is free until 48 hours before arrival. Cancellations inside 48 hours or no-shows are charged the first night.'],
  ['Can we arrange Shangrila Lake trips and Katpana jeep safaris?', 'Yes. Our front desk arranges 4x4 Katpana desert jeep safaris departing right from your hut, sandboards, evening bonfires, and Lower Kachura (Shangrila Lake) day excursions.'],
];

export function buildRouteSchema(
  cleanPath: string,
  origin: string,
  seo: RouteSeoMeta,
  imageUrl: string,
  canonicalUrl: string,
): Array<Record<string, unknown>> {
  const schemas: Array<Record<string, unknown>> = [];
  const crumbs = buildBreadcrumbJsonLd(cleanPath, origin, seo.title);
  if (crumbs) schemas.push(crumbs);

  if (cleanPath === '/faq') {
    schemas.push({
      '@context': 'https://schema.org',
      '@type': 'FAQPage',
      mainEntity: FAQ_JSON_LD_ITEMS.map(([question, answer]) => ({
        '@type': 'Question',
        name: question,
        acceptedAnswer: {
          '@type': 'Answer',
          text: answer,
        },
      })),
    });
  }

  if (seo.type === 'article' && cleanPath.split('/').filter(Boolean).length >= 2) {
    schemas.push({
      '@context': 'https://schema.org',
      '@type': cleanPath.startsWith('/blog/') || cleanPath.startsWith('/journal/') ? 'BlogPosting' : 'Article',
      headline: seo.title.replace(/\s*[—–-]\s*Oasis Resort.*$/i, '').trim(),
      description: seo.description,
      image: [imageUrl],
      mainEntityOfPage: {
        '@type': 'WebPage',
        '@id': canonicalUrl,
      },
      author: {
        '@type': seo.authorName ? 'Person' : 'Organization',
        name: seo.authorName || SITE_NAME,
      },
      publisher: {
        '@type': 'Organization',
        name: SITE_NAME,
        url: `${origin}/`,
      },
      ...(seo.publishedAt ? { datePublished: seo.publishedAt } : {}),
    });
  }

  if (seo.jsonLd) {
    if (Array.isArray(seo.jsonLd)) schemas.push(...seo.jsonLd);
    else schemas.push(seo.jsonLd);
  }
  return schemas;
}

function escapeAttr(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function escapeText(value: string): string {
  return value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

export function serializeJsonLd(data: unknown): string {
  return JSON.stringify(data).replace(/</g, '\\u003c');
}

export function injectSeoHtml(
  html: string,
  pathname: string,
  baseUrl: string,
  override?: Partial<RouteSeoMeta>,
): string {
  const baseSeo = resolveRouteSeo(pathname);
  const seo: RouteSeoMeta = {
    ...baseSeo,
    ...(override || {}),
  };
  const cleanBase = baseUrl.replace(/\/$/, '');
  const cleanPath = pathname === '/' ? '/' : pathname.replace(/\/+$/, '');
  const canonicalPath = seo.canonicalPath || cleanPath;
  const canonicalUrl = `${cleanBase}${canonicalPath === '/' ? '/' : canonicalPath}`;
  const imageUrl = seo.image.startsWith('http') ? seo.image : `${cleanBase}${seo.image}`;
  const isAdminRoute = cleanPath === '/admin' || cleanPath.startsWith('/admin/');
  const isNoIndex = isAdminRoute || Boolean(seo.noindex);
  const robotsValue = isNoIndex
    ? 'noindex, nofollow'
    : 'index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1';

  const routeSchemas = !isNoIndex ? buildRouteSchema(canonicalPath, cleanBase, seo, imageUrl, canonicalUrl) : [];
  const schemaTags = routeSchemas
    .map((schema) => `<script id="oasis-route-schema" type="application/ld+json">${serializeJsonLd(schema)}</script>`)
    .join('\n    ');

  const metaBlock = [
    `<meta name="robots" content="${robotsValue}" />`,
    `<title>${escapeText(seo.title)}</title>`,
    `<meta name="description" content="${escapeAttr(seo.description)}" />`,
    `<meta name="keywords" content="${escapeAttr(seo.keywords || BASE_KEYWORDS)}" />`,
    `<meta name="author" content="${escapeAttr(seo.authorName || SITE_NAME)}" />`,
    `<link rel="canonical" href="${escapeAttr(canonicalUrl)}" />`,
    `<meta property="og:locale" content="en_US" />`,
    `<meta property="og:site_name" content="${escapeAttr(SITE_NAME)}" />`,
    `<meta property="og:type" content="${escapeAttr(seo.type || 'website')}" />`,
    `<meta property="og:url" content="${escapeAttr(canonicalUrl)}" />`,
    `<meta property="og:title" content="${escapeAttr(seo.title)}" />`,
    `<meta property="og:description" content="${escapeAttr(seo.description)}" />`,
    `<meta property="og:image" content="${escapeAttr(imageUrl)}" />`,
    `<meta property="og:image:alt" content="${escapeAttr(seo.imageAlt)}" />`,
    `<meta name="twitter:card" content="summary_large_image" />`,
    `<meta name="twitter:url" content="${escapeAttr(canonicalUrl)}" />`,
    `<meta name="twitter:title" content="${escapeAttr(seo.title)}" />`,
    `<meta name="twitter:description" content="${escapeAttr(seo.description)}" />`,
    `<meta name="twitter:image" content="${escapeAttr(imageUrl)}" />`,
    `<meta name="twitter:image:alt" content="${escapeAttr(seo.imageAlt)}" />`,
    schemaTags,
  ]
    .filter(Boolean)
    .join('\n    ');

  // Replace existing static SEO/social block markers cleanly
  if (html.includes('<!-- SEO_META_START -->') && html.includes('<!-- SEO_META_END -->')) {
    return html.replace(
      /<!-- SEO_META_START -->[\s\S]*?<!-- SEO_META_END -->/,
      `<!-- SEO_META_START -->\n    ${metaBlock}\n    <!-- SEO_META_END -->`,
    );
  }
  return html.replace(/<title>[\s\S]*?<\/title>/, metaBlock);
}
