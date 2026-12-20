import { AMENITIES } from "../../src/constants.js";

export const CITIES = [
  { city: "Marrakech", country: "Morocco", latitude: 31.6295, longitude: -7.9811, areas: ["Medina", "Gueliz", "Hivernage", "Palmeraie", "Kasbah"] },
  { city: "Casablanca", country: "Morocco", latitude: 33.5731, longitude: -7.5898, areas: ["Maarif", "Anfa", "Ain Diab", "Habous", "Racine"] },
  { city: "Rabat", country: "Morocco", latitude: 34.0209, longitude: -6.8416, areas: ["Agdal", "Hassan", "Kasbah des Oudayas", "Medina", "Souissi"] },
  { city: "Fes", country: "Morocco", latitude: 34.0181, longitude: -5.0078, areas: ["Fes el Bali", "Fes el Jdid", "Ville Nouvelle", "Rcif", "Ziat"] },
  { city: "Tangier", country: "Morocco", latitude: 35.7595, longitude: -5.834, areas: ["Medina", "Kasbah", "Malabata", "Iberia", "Marshan"] },
  { city: "Agadir", country: "Morocco", latitude: 30.4278, longitude: -9.5981, areas: ["Founty", "Talborjt", "Marina", "Sonaba", "Agadir Oufella"] },
  { city: "Essaouira", country: "Morocco", latitude: 31.5085, longitude: -9.7595, areas: ["Medina", "Port", "Diabat", "Kasbah", "Mellah"] },
  { city: "Chefchaouen", country: "Morocco", latitude: 35.1688, longitude: -5.2636, areas: ["Medina", "Outa el Hammam", "Ras El Maa", "Souika", "Al-Andalus"] },
  { city: "Ouarzazate", country: "Morocco", latitude: 30.9335, longitude: -6.937, areas: ["Kasbah Taourirt", "Tassoumante", "Tabounte", "Centre", "Ait Kdif"] },
  { city: "Ifrane", country: "Morocco", latitude: 33.5228, longitude: -5.1106, areas: ["Centre", "Hay Riad", "Cedar Forest", "University", "Ras el Ma"] },
];

const TYPES = ["Hotel", "Riad", "Apartment", "Villa", "Guesthouse", "Hostel"];

const STEMS = {
  Hotel: ["Majorelle", "Bahia", "Agdal", "Saadian", "Palm Court", "Kasbah", "Oasis", "Andalus", "Menara", "Anfa"],
  Riad: ["Yasmine", "Nour", "Lalla Zahra", "El Fenn", "Dar Anika", "Sultana", "Le Jardin", "Ambre", "Selma", "Zina"],
  Apartment: ["Gueliz Loft", "Medina Flat", "Corniche Studio", "Rooftop Rooms", "Kasbah Flat", "Harbour Apartment", "Garden Flat", "Medina Suite", "City Apartment", "Terrace Flat"],
  Villa: ["Palmeraie", "Atlas View", "Ocean", "Cedar", "Olive Grove", "Dune", "Golf", "Cliff", "Orange Garden", "Kasbah"],
  Guesthouse: ["Maison Bleue", "Dar Lalla", "House of Orange", "The Courtyard", "Little Medina", "Fig House", "Tea House", "White Patio", "Family House", "Olive House"],
  Hostel: ["Nomad", "Medina Roof", "Surf", "Atlas", "Backpack", "Blue Door", "Traveler", "Dunes", "Kasbah", "Courtyard"],
};

const HOSTS = [
  "Amina El Fassi", "Youssef Bennani", "Sara Cherkaoui", "Omar Tazi", "Leila Amrani",
  "Karim Idrissi", "Nadia Berrada", "Hassan Alaoui", "Imane Chraibi", "Mehdi Squalli",
  "Fatima Zahra Benjelloun", "Rachid El Mansouri", "Salma Kettani", "Adam Bensouda", "Hajar Lahlou",
];

export const IMAGES = [
  "https://images.unsplash.com/photo-1566073771259-6a8506099945?auto=format&fit=crop&w=1400&q=80",
  "https://images.unsplash.com/photo-1520250497591-112f2f40a3f4?auto=format&fit=crop&w=1400&q=80",
  "https://images.unsplash.com/photo-1551882547-ff40c63fe5fa?auto=format&fit=crop&w=1400&q=80",
  "https://images.unsplash.com/photo-1571896349842-33c89424de2d?auto=format&fit=crop&w=1400&q=80",
  "https://images.unsplash.com/photo-1582719478250-c89cae4dc85b?auto=format&fit=crop&w=1400&q=80",
  "https://images.unsplash.com/photo-1542314831-068cd1dbfeeb?auto=format&fit=crop&w=1400&q=80",
  "https://images.unsplash.com/photo-1445019980597-93fa8acb246c?auto=format&fit=crop&w=1400&q=80",
  "https://images.unsplash.com/photo-1564501049412-61c2a3083791?auto=format&fit=crop&w=1400&q=80",
  "https://images.unsplash.com/photo-1618773928121-c32242e63f39?auto=format&fit=crop&w=1400&q=80",
  "https://images.unsplash.com/photo-1590490360182-c33d57733427?auto=format&fit=crop&w=1400&q=80",
  "https://images.unsplash.com/photo-1502672260266-1c1ef2d93688?auto=format&fit=crop&w=1400&q=80",
  "https://images.unsplash.com/photo-1522708323590-d24dbb6b0267?auto=format&fit=crop&w=1400&q=80",
  "https://images.unsplash.com/photo-1493809842364-78817add7ffb?auto=format&fit=crop&w=1400&q=80",
  "https://images.unsplash.com/photo-1505693416388-ac5ce068fe85?auto=format&fit=crop&w=1400&q=80",
  "https://images.unsplash.com/photo-1560448204-e02f11c3d0e2?auto=format&fit=crop&w=1400&q=80",
  "https://images.unsplash.com/photo-1512917774080-9991f1c4c750?auto=format&fit=crop&w=1400&q=80",
  "https://images.unsplash.com/photo-1613490493576-7fde63acd811?auto=format&fit=crop&w=1400&q=80",
  "https://images.unsplash.com/photo-1600596542815-ffad4c1539a9?auto=format&fit=crop&w=1400&q=80",
  "https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=1400&q=80",
  "https://images.unsplash.com/photo-1578683010236-d716f9a3f461?auto=format&fit=crop&w=1400&q=80",
  "https://images.unsplash.com/photo-1540541338287-41700207dee6?auto=format&fit=crop&w=1400&q=80",
  "https://images.unsplash.com/photo-1489749798305-4fea3ae63d43?auto=format&fit=crop&w=1400&q=80",
  "https://images.unsplash.com/photo-1539020140153-e479b8c22e70?auto=format&fit=crop&w=1400&q=80",
  "https://images.unsplash.com/photo-1559592413-7cec4d0cae2b?auto=format&fit=crop&w=1400&q=80",
  "https://images.unsplash.com/photo-1539020140153-e479b8c22e70?auto=format&fit=crop&w=1400&q=80",
  "https://images.unsplash.com/photo-1476514525535-07fb3b4ae5f1?auto=format&fit=crop&w=1400&q=80",
];

const PRICE = {
  Hostel: [110, 140],
  Guesthouse: [240, 220],
  Apartment: [320, 480],
  Riad: [520, 780],
  Hotel: [450, 980],
  Villa: [1200, 1800],
};

const CAPACITY = {
  Hostel: 8,
  Guesthouse: 3,
  Apartment: 2,
  Riad: 4,
  Hotel: 2,
  Villa: 6,
};

function slugify(value) {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}

function displayName(type, stem, city) {
  if (type === "Hotel") return `Hotel ${stem} ${city}`;
  if (type === "Riad") return `Riad ${stem} ${city}`;
  if (type === "Villa") return `Villa ${stem} ${city}`;
  if (type === "Hostel") return `${stem} Hostel ${city}`;
  if (type === "Guesthouse") return `${stem} ${city}`;
  return `${stem} ${city}`;
}

function amenitiesFor(index, type) {
  const picked = ["WiFi"];
  if (type === "Villa" || type === "Riad" || type === "Hotel") picked.push("Swimming Pool");
  if (type === "Apartment" || type === "Villa" || type === "Guesthouse") picked.push("Kitchen");
  if (type === "Hostel" || type === "Hotel") picked.push("Breakfast");
  for (let step = 0; step < 5; step += 1) {
    picked.push(AMENITIES[(index + step * 3) % AMENITIES.length]);
  }
  if (index % 4 === 0) picked.push("Pet Friendly");
  if (type === "Villa") picked.push("Garden", "Terrace");
  return [...new Set(picked)];
}

function article(type) {
  return /^[aeiou]/i.test(type) ? "an" : "a";
}

function description(name, type, city, area, amenities) {
  const kind = type.toLowerCase();
  const lead = [
    `${name} is ${article(kind)} ${kind} in ${area}, ${city}, arranged around a quiet courtyard and built for slow mornings.`,
    `Stay at ${name}, ${article(kind)} ${kind} a short walk from the centre of ${city}, with rooms designed for small groups and longer trips.`,
    `${name} occupies a restored house in ${area}. It is ${article(kind)} ${kind} made for travelers who want a local base in ${city}.`,
  ];
  const tail = amenities.slice(0, 3).join(", ");
  return `${lead[name.length % lead.length]} Guests share ${tail}. The rate shown is per night and the reservation total is calculated by the server from the real stay length.`;
}

export function buildAccommodations() {
  const documents = [];
  let index = 0;
  CITIES.forEach((place, cityIndex) => {
    TYPES.forEach((type, typeIndex) => {
      for (let copy = 0; copy < 2; copy += 1) {
        const stem = STEMS[type][(cityIndex * 2 + copy + typeIndex) % STEMS[type].length];
        const name = displayName(type, stem, place.city);
        const capacity = CAPACITY[type] + ((index + copy) % (type === "Hostel" || type === "Villa" ? 5 : 3));
        const [priceBase, priceSpan] = PRICE[type];
        const pricePerNight = priceBase + ((index * 37 + copy * 19) % priceSpan);
        const ratingAverage = Math.round((3.5 + ((index * 17) % 15) / 10) * 10) / 10;
        const imageStart = (index * 3) % IMAGES.length;
        const images = [0, 1, 2, 3].map((offset) => IMAGES[(imageStart + offset) % IMAGES.length]);
        const area = place.areas[(index + typeIndex) % place.areas.length];
        documents.push({
          name,
          slug: slugify(`${name}-${index + 1}`),
          description: description(name, type, place.city, area, amenitiesFor(index, type)),
          location: {
            city: place.city,
            country: place.country,
            address: `${12 + (index % 70)} ${area}, ${place.city}`,
            coordinates: {
              latitude: Number((place.latitude + ((index % 7) - 3) * 0.012).toFixed(4)),
              longitude: Number((place.longitude + ((index % 5) - 2) * 0.012).toFixed(4)),
            },
          },
          type,
          pricePerNight,
          capacity,
          bedrooms: Math.max(1, Math.ceil(capacity / (type === "Hostel" ? 4 : 2))),
          bathrooms: Math.max(1, Math.ceil(capacity / (type === "Hostel" ? 6 : 3))),
          amenities: amenitiesFor(index, type),
          images,
          rating: {
            average: Math.min(4.9, ratingAverage),
            count: 15 + ((index * 13) % 260),
          },
          host: {
            name: HOSTS[index % HOSTS.length],
            verified: ratingAverage >= 4.2,
          },
          rules: {
            smokingAllowed: index % 11 === 0,
            petsAllowed: amenitiesFor(index, type).includes("Pet Friendly"),
            checkIn: index % 2 === 0 ? "15:00" : "14:00",
            checkOut: "11:00",
          },
          isActive: true,
          bookingVersion: 0,
        });
        index += 1;
      }
    });
  });
  return documents;
}

const COMMENTS = [
  "The courtyard stayed cool in the afternoon and the host explained the neighbourhood carefully.",
  "Clean rooms, a comfortable bed, and breakfast that was worth getting up for.",
  "We walked everywhere from here. The pool was small but quiet.",
  "Exactly as described. The kitchen made a longer stay easy.",
  "Warm welcome and a rooftop that caught the evening light.",
  "Simple, well kept, and a fair price for the location.",
  "The family who hosts here was generous with advice on food and taxis.",
  "A calm room after long days in the medina. Wi-Fi was reliable.",
];

export function buildReviews(accommodations) {
  const reviewers = [
    ["Clara Martin", "clara.martin@example.com"],
    ["Jonas Berg", "jonas.berg@example.com"],
    ["Ines Duarte", "ines.duarte@example.com"],
    ["Noah Keller", "noah.keller@example.com"],
    ["Maya Rahman", "maya.rahman@example.com"],
    ["Leo Moreau", "leo.moreau@example.com"],
  ];
  const reviews = [];
  accommodations.slice(0, 40).forEach((accommodation, accommodationIndex) => {
    for (let copy = 0; copy < 3; copy += 1) {
      const [name, email] = reviewers[(accommodationIndex + copy) % reviewers.length];
      const rating = 3 + ((accommodationIndex + copy * 2) % 3);
      reviews.push({
        accommodationSlug: accommodation.slug,
        user: { name, email },
        rating,
        comment: COMMENTS[(accommodationIndex + copy) % COMMENTS.length],
        createdAt: new Date(Date.UTC(2026, accommodationIndex % 11, 2 + copy * 3)),
      });
    }
  });
  return reviews;
}
