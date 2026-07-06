export interface Property {
  id: string
  images: string[]
  price: number
  unit: string
  address: string
  availability: "Available Now" | "Available Soon" | "Unavailable"
  beds: number
  baths: number
  sqft: number
  amenities: string[]
  saved: boolean
}

const ALL_IMAGES = [
  "/fake-exterior.png",
  "/fake-livingroom.png",
  "/fake-kitchen.png",
  "/fake-bedroom.png",
  "/fake-bathroom.png",
]

export const properties: Property[] = [
  {
    id: "1",
    images: [ALL_IMAGES[0], ALL_IMAGES[1], ALL_IMAGES[2]],
    price: 2850,
    unit: "Unit 2A",
    address: "142 Marlborough St, Boston, MA 02116",
    availability: "Available Now",
    beds: 2,
    baths: 1,
    sqft: 1050,
    amenities: ["Pool", "Gym", "Parking", "Pet-friendly"],
    saved: false,
  },
  {
    id: "2",
    images: [ALL_IMAGES[0], ALL_IMAGES[3], ALL_IMAGES[4]],
    price: 3400,
    unit: "Unit 5B",
    address: "88 Commonwealth Ave, Boston, MA 02215",
    availability: "Available Soon",
    beds: 3,
    baths: 2,
    sqft: 1400,
    amenities: ["Gym", "Rooftop", "Concierge", "Parking"],
    saved: true,
  },
  {
    id: "3",
    images: [ALL_IMAGES[2], ALL_IMAGES[1], ALL_IMAGES[3]],
    price: 1950,
    unit: "Unit 1C",
    address: "23 Tremont St, Boston, MA 02108",
    availability: "Available Now",
    beds: 1,
    baths: 1,
    sqft: 720,
    amenities: ["Laundry", "Bike Storage"],
    saved: false,
  },
  {
    id: "4",
    images: [ALL_IMAGES[0], ALL_IMAGES[1], ALL_IMAGES[2], ALL_IMAGES[3], ALL_IMAGES[4]],
    price: 4200,
    unit: "PH-1",
    address: "500 Atlantic Ave, Boston, MA 02210",
    availability: "Available Now",
    beds: 4,
    baths: 3,
    sqft: 2100,
    amenities: ["Pool", "Gym", "Concierge", "Parking", "Rooftop", "Pet-friendly"],
    saved: false,
  },
  {
    id: "5",
    images: ["https://example.invalid/broken-image.jpg"],
    price: 2200,
    unit: "Unit 3F",
    address: "77 Summer St, Boston, MA 02110",
    availability: "Unavailable",
    beds: 2,
    baths: 1,
    sqft: 890,
    amenities: ["Laundry", "Parking"],
    saved: false,
  },
  {
    id: "6",
    images: [ALL_IMAGES[1], ALL_IMAGES[4], ALL_IMAGES[0]],
    price: 3100,
    unit: "Unit 4D",
    address: "200 State St, Boston, MA 02109",
    availability: "Available Soon",
    beds: 2,
    baths: 2,
    sqft: 1200,
    amenities: ["Gym", "Parking", "Pet-friendly"],
    saved: true,
  },
]
