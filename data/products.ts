import type { Product } from "../types";

/** A deliberately varied, typed seed catalog used by the storefront. */
const catalog: Product[] = [
  {
    id: "prod-01", title: "Ember Mini Smart Speaker", category: "Audio",
    description: "A dependable everyday favorite designed for simple, enjoyable use.", images: ["https://picsum.photos/seed/amazon-1-1/640/640", "https://picsum.photos/seed/amazon-1-2/640/640", "https://picsum.photos/seed/amazon-1-3/640/640", "https://picsum.photos/seed/amazon-1-4/640/640"], price: 19.99, rating: 4.1, reviewCount: 265,
    isPrime: true, isBestSeller: true, isDeal: true, isNew: true,
    priceTier: "budget", discount: { percent: 10, originalPrice: 22.21, requirement: "Clip coupon at checkout" },
    features: ["Designed for everyday use", "Quality-tested construction", "Compact, gift-ready packaging"], specifications: { "Material": "Premium composite", "Color": "Classic", "Warranty": "1 year limited" }
  },
  {
    id: "prod-02", title: "Aurora Wireless Headphones", category: "Audio",
    description: "Thoughtfully made with durable materials and an easy, comfortable design.", images: ["https://picsum.photos/seed/amazon-2-1/640/640", "https://picsum.photos/seed/amazon-2-2/640/640", "https://picsum.photos/seed/amazon-2-3/640/640", "https://picsum.photos/seed/amazon-2-4/640/640"], price: 34.50, rating: 4.3, reviewCount: 402,
    isPrime: false, isBestSeller: false, isDeal: false, isNew: false,
    priceTier: "mid-range", discount: { percent: 15, originalPrice: 40.59, requirement: "Buy 2 or more to save" },
    features: ["Designed for everyday use", "Quality-tested construction", "Compact, gift-ready packaging"], specifications: { "Material": "Premium composite", "Color": "Classic", "Warranty": "1 year limited" }
  },
  {
    id: "prod-03", title: "PixelView 4K Monitor", category: "Monitors",
    description: "A practical upgrade that brings useful performance and lasting value.", images: ["https://picsum.photos/seed/amazon-3-1/640/640", "https://picsum.photos/seed/amazon-3-2/640/640", "https://picsum.photos/seed/amazon-3-3/640/640", "https://picsum.photos/seed/amazon-3-4/640/640"], price: 129.00, rating: 4.5, reviewCount: 539,
    isPrime: true, isBestSeller: false, isDeal: false, isNew: false,
    priceTier: "premium", discount: { percent: 20, originalPrice: 161.25, requirement: "Clip coupon at checkout" },
    features: ["Designed for everyday use", "Quality-tested construction", "Compact, gift-ready packaging"], specifications: { "Material": "Premium composite", "Color": "Classic", "Warranty": "1 year limited" }
  },
  {
    id: "prod-04", title: "Orbit Mechanical Keyboard", category: "Keyboards",
    description: "A dependable everyday favorite designed for simple, enjoyable use.", images: ["https://picsum.photos/seed/amazon-4-1/640/640", "https://picsum.photos/seed/amazon-4-2/640/640", "https://picsum.photos/seed/amazon-4-3/640/640", "https://picsum.photos/seed/amazon-4-4/640/640"], price: 74.99, rating: 4.7, reviewCount: 676,
    isPrime: false, isBestSeller: false, isDeal: true, isNew: false,
    priceTier: "mid-range", discount: { percent: 25, originalPrice: 99.99, requirement: "Buy 2 or more to save" },
    features: ["Designed for everyday use", "Quality-tested construction", "Compact, gift-ready packaging"], specifications: { "Material": "Premium composite", "Color": "Classic", "Warranty": "1 year limited" }
  },
  {
    id: "prod-05", title: "Volt USB-C Hub", category: "Accessories",
    description: "Thoughtfully made with durable materials and an easy, comfortable design.", images: ["https://picsum.photos/seed/amazon-5-1/640/640", "https://picsum.photos/seed/amazon-5-2/640/640", "https://picsum.photos/seed/amazon-5-3/640/640", "https://picsum.photos/seed/amazon-5-4/640/640"], price: 22.00, rating: 4.9, reviewCount: 813,
    isPrime: true, isBestSeller: false, isDeal: false, isNew: true,
    priceTier: "budget", discount: { percent: 10, originalPrice: 24.44, requirement: "Clip coupon at checkout" },
    features: ["Designed for everyday use", "Quality-tested construction", "Compact, gift-ready packaging"], specifications: { "Material": "Premium composite", "Color": "Classic", "Warranty": "1 year limited" }
  },
  {
    id: "prod-06", title: "Nimbus Fitness Tracker", category: "Wearables",
    description: "A practical upgrade that brings useful performance and lasting value.", images: ["https://picsum.photos/seed/amazon-6-1/640/640", "https://picsum.photos/seed/amazon-6-2/640/640", "https://picsum.photos/seed/amazon-6-3/640/640", "https://picsum.photos/seed/amazon-6-4/640/640"], price: 59.95, rating: 4.1, reviewCount: 950,
    isPrime: false, isBestSeller: true, isDeal: false, isNew: false,
    priceTier: "mid-range", discount: { percent: 15, originalPrice: 70.53, requirement: "Buy 2 or more to save" },
    features: ["Designed for everyday use", "Quality-tested construction", "Compact, gift-ready packaging"], specifications: { "Material": "Premium composite", "Color": "Classic", "Warranty": "1 year limited" }
  },
  {
    id: "prod-07", title: "Luma Monitor Light Bar", category: "Accessories",
    description: "A dependable everyday favorite designed for simple, enjoyable use.", images: ["https://picsum.photos/seed/amazon-7-1/640/640", "https://picsum.photos/seed/amazon-7-2/640/640", "https://picsum.photos/seed/amazon-7-3/640/640", "https://picsum.photos/seed/amazon-7-4/640/640"], price: 28.49, rating: 4.3, reviewCount: 1087,
    isPrime: true, isBestSeller: false, isDeal: true, isNew: false,
    priceTier: "mid-range", discount: { percent: 20, originalPrice: 35.61, requirement: "Clip coupon at checkout" },
    features: ["Designed for everyday use", "Quality-tested construction", "Compact, gift-ready packaging"], specifications: { "Material": "Premium composite", "Color": "Classic", "Warranty": "1 year limited" }
  },
  {
    id: "prod-08", title: "Streamline Webcam", category: "Accessories",
    description: "Thoughtfully made with durable materials and an easy, comfortable design.", images: ["https://picsum.photos/seed/amazon-8-1/640/640", "https://picsum.photos/seed/amazon-8-2/640/640", "https://picsum.photos/seed/amazon-8-3/640/640", "https://picsum.photos/seed/amazon-8-4/640/640"], price: 89.00, rating: 4.5, reviewCount: 1224,
    isPrime: false, isBestSeller: false, isDeal: false, isNew: false,
    priceTier: "premium", discount: { percent: 25, originalPrice: 118.67, requirement: "Buy 2 or more to save" },
    features: ["Designed for everyday use", "Quality-tested construction", "Compact, gift-ready packaging"], specifications: { "Material": "Premium composite", "Color": "Classic", "Warranty": "1 year limited" }
  },
  {
    id: "prod-09", title: "Pocket Power Bank", category: "Accessories",
    description: "A practical upgrade that brings useful performance and lasting value.", images: ["https://picsum.photos/seed/amazon-9-1/640/640", "https://picsum.photos/seed/amazon-9-2/640/640", "https://picsum.photos/seed/amazon-9-3/640/640", "https://picsum.photos/seed/amazon-9-4/640/640"], price: 16.99, rating: 4.7, reviewCount: 1361,
    isPrime: true, isBestSeller: false, isDeal: false, isNew: true,
    priceTier: "budget", discount: { percent: 10, originalPrice: 18.88, requirement: "Clip coupon at checkout" },
    features: ["Designed for everyday use", "Quality-tested construction", "Compact, gift-ready packaging"], specifications: { "Material": "Premium composite", "Color": "Classic", "Warranty": "1 year limited" }
  },
  {
    id: "prod-10", title: "Aero Bluetooth Speaker", category: "Audio",
    description: "A dependable everyday favorite designed for simple, enjoyable use.", images: ["https://picsum.photos/seed/amazon-10-1/640/640", "https://picsum.photos/seed/amazon-10-2/640/640", "https://picsum.photos/seed/amazon-10-3/640/640", "https://picsum.photos/seed/amazon-10-4/640/640"], price: 44.95, rating: 4.9, reviewCount: 1498,
    isPrime: false, isBestSeller: false, isDeal: true, isNew: false,
    priceTier: "mid-range", discount: { percent: 15, originalPrice: 52.88, requirement: "Buy 2 or more to save" },
    features: ["Designed for everyday use", "Quality-tested construction", "Compact, gift-ready packaging"], specifications: { "Material": "Premium composite", "Color": "Classic", "Warranty": "1 year limited" }
  },
  {
    id: "prod-11", title: "Beacon 4K Streaming Stick", category: "Accessories",
    description: "A dependable everyday favorite designed for simple, enjoyable use.", images: ["https://picsum.photos/seed/amazon-11-1/640/640", "https://picsum.photos/seed/amazon-11-2/640/640", "https://picsum.photos/seed/amazon-11-3/640/640", "https://picsum.photos/seed/amazon-11-4/640/640"], price: 19.99, rating: 4.1, reviewCount: 1635,
    isPrime: true, isBestSeller: true, isDeal: true, isNew: true,
    priceTier: "budget", discount: { percent: 10, originalPrice: 22.21, requirement: "Clip coupon at checkout" },
    features: ["Designed for everyday use", "Quality-tested construction", "Compact, gift-ready packaging"], specifications: { "Material": "Premium composite", "Color": "Classic", "Warranty": "1 year limited" }
  },
  {
    id: "prod-12", title: "Tactile 60% Mechanical Keyboard", category: "Keyboards",
    description: "Thoughtfully made with durable materials and an easy, comfortable design.", images: ["https://picsum.photos/seed/amazon-12-1/640/640", "https://picsum.photos/seed/amazon-12-2/640/640", "https://picsum.photos/seed/amazon-12-3/640/640", "https://picsum.photos/seed/amazon-12-4/640/640"], price: 34.50, rating: 4.3, reviewCount: 1772,
    isPrime: false, isBestSeller: false, isDeal: false, isNew: false,
    priceTier: "mid-range", discount: { percent: 15, originalPrice: 40.59, requirement: "Buy 2 or more to save" },
    features: ["Designed for everyday use", "Quality-tested construction", "Compact, gift-ready packaging"], specifications: { "Material": "Premium composite", "Color": "Classic", "Warranty": "1 year limited" }
  },
  {
    id: "prod-13", title: "Apex Ultrawide 34-inch Monitor", category: "Monitors",
    description: "A practical upgrade that brings useful performance and lasting value.", images: ["https://picsum.photos/seed/amazon-13-1/640/640", "https://picsum.photos/seed/amazon-13-2/640/640", "https://picsum.photos/seed/amazon-13-3/640/640", "https://picsum.photos/seed/amazon-13-4/640/640"], price: 129.00, rating: 4.5, reviewCount: 1909,
    isPrime: true, isBestSeller: false, isDeal: false, isNew: false,
    priceTier: "premium", discount: { percent: 20, originalPrice: 161.25, requirement: "Clip coupon at checkout" },
    features: ["Designed for everyday use", "Quality-tested construction", "Compact, gift-ready packaging"], specifications: { "Material": "Premium composite", "Color": "Classic", "Warranty": "1 year limited" }
  },
  {
    id: "prod-14", title: "Rivo Noise-Cancelling Headphones", category: "Audio",
    description: "A dependable everyday favorite designed for simple, enjoyable use.", images: ["https://picsum.photos/seed/amazon-14-1/640/640", "https://picsum.photos/seed/amazon-14-2/640/640", "https://picsum.photos/seed/amazon-14-3/640/640", "https://picsum.photos/seed/amazon-14-4/640/640"], price: 74.99, rating: 4.7, reviewCount: 2046,
    isPrime: false, isBestSeller: false, isDeal: true, isNew: false,
    priceTier: "mid-range", discount: { percent: 25, originalPrice: 99.99, requirement: "Buy 2 or more to save" },
    features: ["Designed for everyday use", "Quality-tested construction", "Compact, gift-ready packaging"], specifications: { "Material": "Premium composite", "Color": "Classic", "Warranty": "1 year limited" }
  },
  {
    id: "prod-15", title: "Kestrel Low-Profile Keyboard", category: "Keyboards",
    description: "Thoughtfully made with durable materials and an easy, comfortable design.", images: ["https://picsum.photos/seed/amazon-15-1/640/640", "https://picsum.photos/seed/amazon-15-2/640/640", "https://picsum.photos/seed/amazon-15-3/640/640", "https://picsum.photos/seed/amazon-15-4/640/640"], price: 22.00, rating: 4.9, reviewCount: 2183,
    isPrime: true, isBestSeller: false, isDeal: false, isNew: true,
    priceTier: "budget", discount: { percent: 10, originalPrice: 24.44, requirement: "Clip coupon at checkout" },
    features: ["Designed for everyday use", "Quality-tested construction", "Compact, gift-ready packaging"], specifications: { "Material": "Premium composite", "Color": "Classic", "Warranty": "1 year limited" }
  },
  {
    id: "prod-16", title: "Titan 8-Port USB 3.2 Hub", category: "Accessories",
    description: "A practical upgrade that brings useful performance and lasting value.", images: ["https://picsum.photos/seed/amazon-16-1/640/640", "https://picsum.photos/seed/amazon-16-2/640/640", "https://picsum.photos/seed/amazon-16-3/640/640", "https://picsum.photos/seed/amazon-16-4/640/640"], price: 59.95, rating: 4.1, reviewCount: 2320,
    isPrime: false, isBestSeller: true, isDeal: false, isNew: false,
    priceTier: "mid-range", discount: { percent: 15, originalPrice: 70.53, requirement: "Buy 2 or more to save" },
    features: ["Designed for everyday use", "Quality-tested construction", "Compact, gift-ready packaging"], specifications: { "Material": "Premium composite", "Color": "Classic", "Warranty": "1 year limited" }
  },
  {
    id: "prod-17", title: "PortaView 15-inch Portable Monitor", category: "Monitors",
    description: "A dependable everyday favorite designed for simple, enjoyable use.", images: ["https://picsum.photos/seed/amazon-17-1/640/640", "https://picsum.photos/seed/amazon-17-2/640/640", "https://picsum.photos/seed/amazon-17-3/640/640", "https://picsum.photos/seed/amazon-17-4/640/640"], price: 28.49, rating: 4.3, reviewCount: 2457,
    isPrime: true, isBestSeller: false, isDeal: true, isNew: false,
    priceTier: "mid-range", discount: { percent: 20, originalPrice: 35.61, requirement: "Clip coupon at checkout" },
    features: ["Designed for everyday use", "Quality-tested construction", "Compact, gift-ready packaging"], specifications: { "Material": "Premium composite", "Color": "Classic", "Warranty": "1 year limited" }
  },
  {
    id: "prod-18", title: "Sonata Desktop Speaker Pair", category: "Audio",
    description: "Thoughtfully made with durable materials and an easy, comfortable design.", images: ["https://picsum.photos/seed/amazon-18-1/640/640", "https://picsum.photos/seed/amazon-18-2/640/640", "https://picsum.photos/seed/amazon-18-3/640/640", "https://picsum.photos/seed/amazon-18-4/640/640"], price: 89.00, rating: 4.5, reviewCount: 2594,
    isPrime: false, isBestSeller: false, isDeal: false, isNew: false,
    priceTier: "premium", discount: { percent: 25, originalPrice: 118.67, requirement: "Buy 2 or more to save" },
    features: ["Designed for everyday use", "Quality-tested construction", "Compact, gift-ready packaging"], specifications: { "Material": "Premium composite", "Color": "Classic", "Warranty": "1 year limited" }
  },
  {
    id: "prod-19", title: "Onyx Wireless Numeric Keypad", category: "Keyboards",
    description: "A practical upgrade that brings useful performance and lasting value.", images: ["https://picsum.photos/seed/amazon-19-1/640/640", "https://picsum.photos/seed/amazon-19-2/640/640", "https://picsum.photos/seed/amazon-19-3/640/640", "https://picsum.photos/seed/amazon-19-4/640/640"], price: 16.99, rating: 4.7, reviewCount: 2731,
    isPrime: true, isBestSeller: false, isDeal: false, isNew: true,
    priceTier: "budget", discount: { percent: 10, originalPrice: 18.88, requirement: "Clip coupon at checkout" },
    features: ["Designed for everyday use", "Quality-tested construction", "Compact, gift-ready packaging"], specifications: { "Material": "Premium composite", "Color": "Classic", "Warranty": "1 year limited" }
  },
  {
    id: "prod-20", title: "Glide Extended Desk Mat", category: "Accessories",
    description: "A dependable everyday favorite designed for simple, enjoyable use.", images: ["https://picsum.photos/seed/amazon-20-1/640/640", "https://picsum.photos/seed/amazon-20-2/640/640", "https://picsum.photos/seed/amazon-20-3/640/640", "https://picsum.photos/seed/amazon-20-4/640/640"], price: 44.95, rating: 4.9, reviewCount: 2868,
    isPrime: false, isBestSeller: false, isDeal: true, isNew: false,
    priceTier: "mid-range", discount: { percent: 15, originalPrice: 52.88, requirement: "Buy 2 or more to save" },
    features: ["Designed for everyday use", "Quality-tested construction", "Compact, gift-ready packaging"], specifications: { "Material": "Premium composite", "Color": "Classic", "Warranty": "1 year limited" }
  },
  {
    id: "prod-21", title: "Vault 2TB Portable SSD", category: "Storage",
    description: "A dependable everyday favorite designed for simple, enjoyable use.", images: ["https://picsum.photos/seed/amazon-21-1/640/640", "https://picsum.photos/seed/amazon-21-2/640/640", "https://picsum.photos/seed/amazon-21-3/640/640", "https://picsum.photos/seed/amazon-21-4/640/640"], price: 19.99, rating: 4.1, reviewCount: 3005,
    isPrime: true, isBestSeller: true, isDeal: true, isNew: true,
    priceTier: "budget", discount: { percent: 10, originalPrice: 22.21, requirement: "Clip coupon at checkout" },
    features: ["Designed for everyday use", "Quality-tested construction", "Compact, gift-ready packaging"], specifications: { "Material": "Premium composite", "Color": "Classic", "Warranty": "1 year limited" }
  },
  {
    id: "prod-22", title: "Verdant 27-inch Studio Display", category: "Monitors",
    description: "Thoughtfully made with durable materials and an easy, comfortable design.", images: ["https://picsum.photos/seed/amazon-22-1/640/640", "https://picsum.photos/seed/amazon-22-2/640/640", "https://picsum.photos/seed/amazon-22-3/640/640", "https://picsum.photos/seed/amazon-22-4/640/640"], price: 34.50, rating: 4.3, reviewCount: 3142,
    isPrime: false, isBestSeller: false, isDeal: false, isNew: false,
    priceTier: "mid-range", discount: { percent: 15, originalPrice: 40.59, requirement: "Buy 2 or more to save" },
    features: ["Designed for everyday use", "Quality-tested construction", "Compact, gift-ready packaging"], specifications: { "Material": "Premium composite", "Color": "Classic", "Warranty": "1 year limited" }
  },
  {
    id: "prod-23", title: "Ridge Laptop Privacy Screen", category: "Accessories",
    description: "A practical upgrade that brings useful performance and lasting value.", images: ["https://picsum.photos/seed/amazon-23-1/640/640", "https://picsum.photos/seed/amazon-23-2/640/640", "https://picsum.photos/seed/amazon-23-3/640/640", "https://picsum.photos/seed/amazon-23-4/640/640"], price: 129.00, rating: 4.5, reviewCount: 3279,
    isPrime: true, isBestSeller: false, isDeal: false, isNew: false,
    priceTier: "premium", discount: { percent: 20, originalPrice: 161.25, requirement: "Clip coupon at checkout" },
    features: ["Designed for everyday use", "Quality-tested construction", "Compact, gift-ready packaging"], specifications: { "Material": "Premium composite", "Color": "Classic", "Warranty": "1 year limited" }
  },
  {
    id: "prod-24", title: "Voyager Ergonomic Split Keyboard", category: "Keyboards",
    description: "A dependable everyday favorite designed for simple, enjoyable use.", images: ["https://picsum.photos/seed/amazon-24-1/640/640", "https://picsum.photos/seed/amazon-24-2/640/640", "https://picsum.photos/seed/amazon-24-3/640/640", "https://picsum.photos/seed/amazon-24-4/640/640"], price: 74.99, rating: 4.7, reviewCount: 3416,
    isPrime: false, isBestSeller: false, isDeal: true, isNew: false,
    priceTier: "mid-range", discount: { percent: 25, originalPrice: 99.99, requirement: "Buy 2 or more to save" },
    features: ["Designed for everyday use", "Quality-tested construction", "Compact, gift-ready packaging"], specifications: { "Material": "Premium composite", "Color": "Classic", "Warranty": "1 year limited" }
  },
  {
    id: "prod-25", title: "Cache 256GB USB-C Flash Drive", category: "Storage",
    description: "Thoughtfully made with durable materials and an easy, comfortable design.", images: ["https://picsum.photos/seed/amazon-25-1/640/640", "https://picsum.photos/seed/amazon-25-2/640/640", "https://picsum.photos/seed/amazon-25-3/640/640", "https://picsum.photos/seed/amazon-25-4/640/640"], price: 22.00, rating: 4.9, reviewCount: 3553,
    isPrime: true, isBestSeller: false, isDeal: false, isNew: true,
    priceTier: "budget", discount: { percent: 10, originalPrice: 24.44, requirement: "Clip coupon at checkout" },
    features: ["Designed for everyday use", "Quality-tested construction", "Compact, gift-ready packaging"], specifications: { "Material": "Premium composite", "Color": "Classic", "Warranty": "1 year limited" }
  },
  {
    id: "prod-26", title: "Drift 1TB NVMe Enclosure", category: "Storage",
    description: "A practical upgrade that brings useful performance and lasting value.", images: ["https://picsum.photos/seed/amazon-26-1/640/640", "https://picsum.photos/seed/amazon-26-2/640/640", "https://picsum.photos/seed/amazon-26-3/640/640", "https://picsum.photos/seed/amazon-26-4/640/640"], price: 59.95, rating: 4.1, reviewCount: 3690,
    isPrime: false, isBestSeller: true, isDeal: false, isNew: false,
    priceTier: "mid-range", discount: { percent: 15, originalPrice: 70.53, requirement: "Buy 2 or more to save" },
    features: ["Designed for everyday use", "Quality-tested construction", "Compact, gift-ready packaging"], specifications: { "Material": "Premium composite", "Color": "Classic", "Warranty": "1 year limited" }
  },
  {
    id: "prod-27", title: "Vector 4-Port KVM Switch", category: "Accessories",
    description: "A dependable everyday favorite designed for simple, enjoyable use.", images: ["https://picsum.photos/seed/amazon-27-1/640/640", "https://picsum.photos/seed/amazon-27-2/640/640", "https://picsum.photos/seed/amazon-27-3/640/640", "https://picsum.photos/seed/amazon-27-4/640/640"], price: 28.49, rating: 4.3, reviewCount: 3827,
    isPrime: true, isBestSeller: false, isDeal: true, isNew: false,
    priceTier: "mid-range", discount: { percent: 20, originalPrice: 35.61, requirement: "Clip coupon at checkout" },
    features: ["Designed for everyday use", "Quality-tested construction", "Compact, gift-ready packaging"], specifications: { "Material": "Premium composite", "Color": "Classic", "Warranty": "1 year limited" }
  },
  {
    id: "prod-28", title: "Silo 4TB Desktop Hard Drive", category: "Storage",
    description: "Thoughtfully made with durable materials and an easy, comfortable design.", images: ["https://picsum.photos/seed/amazon-28-1/640/640", "https://picsum.photos/seed/amazon-28-2/640/640", "https://picsum.photos/seed/amazon-28-3/640/640", "https://picsum.photos/seed/amazon-28-4/640/640"], price: 89.00, rating: 4.5, reviewCount: 3964,
    isPrime: false, isBestSeller: false, isDeal: false, isNew: false,
    priceTier: "premium", discount: { percent: 25, originalPrice: 118.67, requirement: "Buy 2 or more to save" },
    features: ["Designed for everyday use", "Quality-tested construction", "Compact, gift-ready packaging"], specifications: { "Material": "Premium composite", "Color": "Classic", "Warranty": "1 year limited" }
  },
  {
    id: "prod-29", title: "Sentry 24-inch Privacy Monitor", category: "Monitors",
    description: "A practical upgrade that brings useful performance and lasting value.", images: ["https://picsum.photos/seed/amazon-29-1/640/640", "https://picsum.photos/seed/amazon-29-2/640/640", "https://picsum.photos/seed/amazon-29-3/640/640", "https://picsum.photos/seed/amazon-29-4/640/640"], price: 16.99, rating: 4.7, reviewCount: 4101,
    isPrime: true, isBestSeller: false, isDeal: false, isNew: true,
    priceTier: "budget", discount: { percent: 10, originalPrice: 18.88, requirement: "Clip coupon at checkout" },
    features: ["Designed for everyday use", "Quality-tested construction", "Compact, gift-ready packaging"], specifications: { "Material": "Premium composite", "Color": "Classic", "Warranty": "1 year limited" }
  },
  {
    id: "prod-30", title: "Ridge USB-C Docking Station", category: "Accessories",
    description: "A dependable everyday favorite designed for simple, enjoyable use.", images: ["https://picsum.photos/seed/amazon-30-1/640/640", "https://picsum.photos/seed/amazon-30-2/640/640", "https://picsum.photos/seed/amazon-30-3/640/640", "https://picsum.photos/seed/amazon-30-4/640/640"], price: 44.95, rating: 4.9, reviewCount: 4238,
    isPrime: false, isBestSeller: false, isDeal: true, isNew: false,
    priceTier: "mid-range", discount: { percent: 15, originalPrice: 52.88, requirement: "Buy 2 or more to save" },
    features: ["Designed for everyday use", "Quality-tested construction", "Compact, gift-ready packaging"], specifications: { "Material": "Premium composite", "Color": "Classic", "Warranty": "1 year limited" }
  },
  {
    id: "prod-31", title: "Nova Wireless Mouse", category: "Accessories",
    description: "A dependable everyday favorite designed for simple, enjoyable use.", images: ["https://picsum.photos/seed/amazon-31-1/640/640", "https://picsum.photos/seed/amazon-31-2/640/640", "https://picsum.photos/seed/amazon-31-3/640/640", "https://picsum.photos/seed/amazon-31-4/640/640"], price: 19.99, rating: 4.1, reviewCount: 4375,
    isPrime: true, isBestSeller: true, isDeal: true, isNew: true,
    priceTier: "budget", discount: { percent: 10, originalPrice: 22.21, requirement: "Clip coupon at checkout" },
    features: ["Designed for everyday use", "Quality-tested construction", "Compact, gift-ready packaging"], specifications: { "Material": "Premium composite", "Color": "Classic", "Warranty": "1 year limited" }
  },
  {
    id: "prod-32", title: "Orbit Laptop Stand", category: "Accessories",
    description: "Thoughtfully made with durable materials and an easy, comfortable design.", images: ["https://picsum.photos/seed/amazon-32-1/640/640", "https://picsum.photos/seed/amazon-32-2/640/640", "https://picsum.photos/seed/amazon-32-3/640/640", "https://picsum.photos/seed/amazon-32-4/640/640"], price: 34.50, rating: 4.3, reviewCount: 4512,
    isPrime: false, isBestSeller: false, isDeal: false, isNew: false,
    priceTier: "mid-range", discount: { percent: 15, originalPrice: 40.59, requirement: "Buy 2 or more to save" },
    features: ["Designed for everyday use", "Quality-tested construction", "Compact, gift-ready packaging"], specifications: { "Material": "Premium composite", "Color": "Classic", "Warranty": "1 year limited" }
  },
  {
    id: "prod-33", title: "ClearView 1080p Monitor", category: "Monitors",
    description: "A practical upgrade that brings useful performance and lasting value.", images: ["https://picsum.photos/seed/amazon-33-1/640/640", "https://picsum.photos/seed/amazon-33-2/640/640", "https://picsum.photos/seed/amazon-33-3/640/640", "https://picsum.photos/seed/amazon-33-4/640/640"], price: 129.00, rating: 4.5, reviewCount: 4649,
    isPrime: true, isBestSeller: false, isDeal: false, isNew: false,
    priceTier: "premium", discount: { percent: 20, originalPrice: 161.25, requirement: "Clip coupon at checkout" },
    features: ["Designed for everyday use", "Quality-tested construction", "Compact, gift-ready packaging"], specifications: { "Material": "Premium composite", "Color": "Classic", "Warranty": "1 year limited" }
  },
  {
    id: "prod-34", title: "Keycraft Mechanical Keyboard", category: "Keyboards",
    description: "A dependable everyday favorite designed for simple, enjoyable use.", images: ["https://picsum.photos/seed/amazon-34-1/640/640", "https://picsum.photos/seed/amazon-34-2/640/640", "https://picsum.photos/seed/amazon-34-3/640/640", "https://picsum.photos/seed/amazon-34-4/640/640"], price: 74.99, rating: 4.7, reviewCount: 4786,
    isPrime: false, isBestSeller: false, isDeal: true, isNew: false,
    priceTier: "mid-range", discount: { percent: 25, originalPrice: 99.99, requirement: "Buy 2 or more to save" },
    features: ["Designed for everyday use", "Quality-tested construction", "Compact, gift-ready packaging"], specifications: { "Material": "Premium composite", "Color": "Classic", "Warranty": "1 year limited" }
  },
  {
    id: "prod-35", title: "Pulse USB Microphone", category: "Audio",
    description: "Thoughtfully made with durable materials and an easy, comfortable design.", images: ["https://picsum.photos/seed/amazon-35-1/640/640", "https://picsum.photos/seed/amazon-35-2/640/640", "https://picsum.photos/seed/amazon-35-3/640/640", "https://picsum.photos/seed/amazon-35-4/640/640"], price: 22.00, rating: 4.9, reviewCount: 4923,
    isPrime: true, isBestSeller: false, isDeal: false, isNew: true,
    priceTier: "budget", discount: { percent: 10, originalPrice: 24.44, requirement: "Clip coupon at checkout" },
    features: ["Designed for everyday use", "Quality-tested construction", "Compact, gift-ready packaging"], specifications: { "Material": "Premium composite", "Color": "Classic", "Warranty": "1 year limited" }
  },
  {
    id: "prod-36", title: "Arc Laptop Backpack", category: "Accessories",
    description: "A practical upgrade that brings useful performance and lasting value.", images: ["https://picsum.photos/seed/amazon-36-1/640/640", "https://picsum.photos/seed/amazon-36-2/640/640", "https://picsum.photos/seed/amazon-36-3/640/640", "https://picsum.photos/seed/amazon-36-4/640/640"], price: 59.95, rating: 4.1, reviewCount: 5060,
    isPrime: false, isBestSeller: true, isDeal: false, isNew: false,
    priceTier: "mid-range", discount: { percent: 15, originalPrice: 70.53, requirement: "Buy 2 or more to save" },
    features: ["Designed for everyday use", "Quality-tested construction", "Compact, gift-ready packaging"], specifications: { "Material": "Premium composite", "Color": "Classic", "Warranty": "1 year limited" }
  },
  {
    id: "prod-37", title: "LinkPro Ethernet Adapter", category: "Accessories",
    description: "A dependable everyday favorite designed for simple, enjoyable use.", images: ["https://picsum.photos/seed/amazon-37-1/640/640", "https://picsum.photos/seed/amazon-37-2/640/640", "https://picsum.photos/seed/amazon-37-3/640/640", "https://picsum.photos/seed/amazon-37-4/640/640"], price: 28.49, rating: 4.3, reviewCount: 5197,
    isPrime: true, isBestSeller: false, isDeal: true, isNew: false,
    priceTier: "mid-range", discount: { percent: 20, originalPrice: 35.61, requirement: "Clip coupon at checkout" },
    features: ["Designed for everyday use", "Quality-tested construction", "Compact, gift-ready packaging"], specifications: { "Material": "Premium composite", "Color": "Classic", "Warranty": "1 year limited" }
  },
  {
    id: "prod-38", title: "PixelGuard Webcam", category: "Accessories",
    description: "Thoughtfully made with durable materials and an easy, comfortable design.", images: ["https://picsum.photos/seed/amazon-38-1/640/640", "https://picsum.photos/seed/amazon-38-2/640/640", "https://picsum.photos/seed/amazon-38-3/640/640", "https://picsum.photos/seed/amazon-38-4/640/640"], price: 89.00, rating: 4.5, reviewCount: 5334,
    isPrime: false, isBestSeller: false, isDeal: false, isNew: false,
    priceTier: "premium", discount: { percent: 25, originalPrice: 118.67, requirement: "Buy 2 or more to save" },
    features: ["Designed for everyday use", "Quality-tested construction", "Compact, gift-ready packaging"], specifications: { "Material": "Premium composite", "Color": "Classic", "Warranty": "1 year limited" }
  },
  {
    id: "prod-39", title: "Swift External SSD", category: "Storage",
    description: "A practical upgrade that brings useful performance and lasting value.", images: ["https://picsum.photos/seed/amazon-39-1/640/640", "https://picsum.photos/seed/amazon-39-2/640/640", "https://picsum.photos/seed/amazon-39-3/640/640", "https://picsum.photos/seed/amazon-39-4/640/640"], price: 16.99, rating: 4.7, reviewCount: 5471,
    isPrime: true, isBestSeller: false, isDeal: false, isNew: true,
    priceTier: "budget", discount: { percent: 10, originalPrice: 18.88, requirement: "Clip coupon at checkout" },
    features: ["Designed for everyday use", "Quality-tested construction", "Compact, gift-ready packaging"], specifications: { "Material": "Premium composite", "Color": "Classic", "Warranty": "1 year limited" }
  },
  {
    id: "prod-40", title: "Halo Tenkeyless Keyboard", category: "Keyboards",
    description: "A dependable everyday favorite designed for simple, enjoyable use.", images: ["https://picsum.photos/seed/amazon-40-1/640/640", "https://picsum.photos/seed/amazon-40-2/640/640", "https://picsum.photos/seed/amazon-40-3/640/640", "https://picsum.photos/seed/amazon-40-4/640/640"], price: 19.99, rating: 4.1, reviewCount: 5608,
    isPrime: true, isBestSeller: true, isDeal: true, isNew: true,
    priceTier: "budget", discount: { percent: 10, originalPrice: 22.21, requirement: "Clip coupon at checkout" },
    features: ["Designed for everyday use", "Quality-tested construction", "Compact, gift-ready packaging"], specifications: { "Material": "Premium composite", "Color": "Classic", "Warranty": "1 year limited" }
  },
  {
    id: "prod-41", title: "Lumen Color-Grading Monitor", category: "Monitors",
    description: "Thoughtfully made with durable materials and an easy, comfortable design.", images: ["https://picsum.photos/seed/amazon-41-1/640/640", "https://picsum.photos/seed/amazon-41-2/640/640", "https://picsum.photos/seed/amazon-41-3/640/640", "https://picsum.photos/seed/amazon-41-4/640/640"], price: 34.50, rating: 4.3, reviewCount: 5745,
    isPrime: false, isBestSeller: false, isDeal: false, isNew: false,
    priceTier: "mid-range", discount: { percent: 15, originalPrice: 40.59, requirement: "Buy 2 or more to save" },
    features: ["Designed for everyday use", "Quality-tested construction", "Compact, gift-ready packaging"], specifications: { "Material": "Premium composite", "Color": "Classic", "Warranty": "1 year limited" }
  },
  {
    id: "prod-42", title: "Pulse Smartwatch S2", category: "Wearables",
    description: "A practical upgrade that brings useful performance and lasting value.", images: ["https://picsum.photos/seed/amazon-42-1/640/640", "https://picsum.photos/seed/amazon-42-2/640/640", "https://picsum.photos/seed/amazon-42-3/640/640", "https://picsum.photos/seed/amazon-42-4/640/640"], price: 129.00, rating: 4.5, reviewCount: 5882,
    isPrime: true, isBestSeller: false, isDeal: false, isNew: false,
    priceTier: "premium", discount: { percent: 20, originalPrice: 161.25, requirement: "Clip coupon at checkout" },
    features: ["Designed for everyday use", "Quality-tested construction", "Compact, gift-ready packaging"], specifications: { "Material": "Premium composite", "Color": "Classic", "Warranty": "1 year limited" }
  },
  {
    id: "prod-43", title: "Cadence Open-Ear Earbuds", category: "Audio",
    description: "A dependable everyday favorite designed for simple, enjoyable use.", images: ["https://picsum.photos/seed/amazon-43-1/640/640", "https://picsum.photos/seed/amazon-43-2/640/640", "https://picsum.photos/seed/amazon-43-3/640/640", "https://picsum.photos/seed/amazon-43-4/640/640"], price: 74.99, rating: 4.7, reviewCount: 6019,
    isPrime: false, isBestSeller: false, isDeal: true, isNew: false,
    priceTier: "mid-range", discount: { percent: 25, originalPrice: 99.99, requirement: "Buy 2 or more to save" },
    features: ["Designed for everyday use", "Quality-tested construction", "Compact, gift-ready packaging"], specifications: { "Material": "Premium composite", "Color": "Classic", "Warranty": "1 year limited" }
  },
  {
    id: "prod-44", title: "Stride GPS Running Watch", category: "Wearables",
    description: "Thoughtfully made with durable materials and an easy, comfortable design.", images: ["https://picsum.photos/seed/amazon-44-1/640/640", "https://picsum.photos/seed/amazon-44-2/640/640", "https://picsum.photos/seed/amazon-44-3/640/640", "https://picsum.photos/seed/amazon-44-4/640/640"], price: 22.00, rating: 4.9, reviewCount: 6156,
    isPrime: true, isBestSeller: false, isDeal: false, isNew: true,
    priceTier: "budget", discount: { percent: 10, originalPrice: 24.44, requirement: "Clip coupon at checkout" },
    features: ["Designed for everyday use", "Quality-tested construction", "Compact, gift-ready packaging"], specifications: { "Material": "Premium composite", "Color": "Classic", "Warranty": "1 year limited" }
  },
  {
    id: "prod-45", title: "Aura Sleep Ring", category: "Wearables",
    description: "A practical upgrade that brings useful performance and lasting value.", images: ["https://picsum.photos/seed/amazon-45-1/640/640", "https://picsum.photos/seed/amazon-45-2/640/640", "https://picsum.photos/seed/amazon-45-3/640/640", "https://picsum.photos/seed/amazon-45-4/640/640"], price: 59.95, rating: 4.1, reviewCount: 6293,
    isPrime: false, isBestSeller: true, isDeal: false, isNew: false,
    priceTier: "mid-range", discount: { percent: 15, originalPrice: 70.53, requirement: "Buy 2 or more to save" },
    features: ["Designed for everyday use", "Quality-tested construction", "Compact, gift-ready packaging"], specifications: { "Material": "Premium composite", "Color": "Classic", "Warranty": "1 year limited" }
  },
  {
    id: "prod-46", title: "Vista Smart Glasses", category: "Wearables",
    description: "A dependable everyday favorite designed for simple, enjoyable use.", images: ["https://picsum.photos/seed/amazon-46-1/640/640", "https://picsum.photos/seed/amazon-46-2/640/640", "https://picsum.photos/seed/amazon-46-3/640/640", "https://picsum.photos/seed/amazon-46-4/640/640"], price: 28.49, rating: 4.3, reviewCount: 6430,
    isPrime: true, isBestSeller: false, isDeal: true, isNew: false,
    priceTier: "mid-range", discount: { percent: 20, originalPrice: 35.61, requirement: "Clip coupon at checkout" },
    features: ["Designed for everyday use", "Quality-tested construction", "Compact, gift-ready packaging"], specifications: { "Material": "Premium composite", "Color": "Classic", "Warranty": "1 year limited" }
  },
  {
    id: "prod-47", title: "Chorus Conference Speakerphone", category: "Audio",
    description: "Thoughtfully made with durable materials and an easy, comfortable design.", images: ["https://picsum.photos/seed/amazon-47-1/640/640", "https://picsum.photos/seed/amazon-47-2/640/640", "https://picsum.photos/seed/amazon-47-3/640/640", "https://picsum.photos/seed/amazon-47-4/640/640"], price: 89.00, rating: 4.5, reviewCount: 6567,
    isPrime: false, isBestSeller: false, isDeal: false, isNew: false,
    priceTier: "premium", discount: { percent: 25, originalPrice: 118.67, requirement: "Buy 2 or more to save" },
    features: ["Designed for everyday use", "Quality-tested construction", "Compact, gift-ready packaging"], specifications: { "Material": "Premium composite", "Color": "Classic", "Warranty": "1 year limited" }
  },
  {
    id: "prod-48", title: "Sprout Kids Smartwatch", category: "Wearables",
    description: "A practical upgrade that brings useful performance and lasting value.", images: ["https://picsum.photos/seed/amazon-48-1/640/640", "https://picsum.photos/seed/amazon-48-2/640/640", "https://picsum.photos/seed/amazon-48-3/640/640", "https://picsum.photos/seed/amazon-48-4/640/640"], price: 16.99, rating: 4.7, reviewCount: 6704,
    isPrime: true, isBestSeller: false, isDeal: false, isNew: true,
    priceTier: "budget", discount: { percent: 10, originalPrice: 18.88, requirement: "Clip coupon at checkout" },
    features: ["Designed for everyday use", "Quality-tested construction", "Compact, gift-ready packaging"], specifications: { "Material": "Premium composite", "Color": "Classic", "Warranty": "1 year limited" }
  }
];

/** Invented house brands, matched to each product's name so the brand facet and
 *  card/PDP brand lines stay coherent as the catalog changes. */
const BRAND_BY_ID: Record<string, string> = {
  "prod-01": "Ember", "prod-02": "Aurora", "prod-03": "PixelView", "prod-04": "Orbit",
  "prod-05": "Volt", "prod-06": "Nimbus", "prod-07": "Luma", "prod-08": "Streamline",
  "prod-09": "Ampere", "prod-10": "Aero", "prod-11": "Beacon", "prod-12": "Tactile",
  "prod-13": "Apex", "prod-14": "Rivo", "prod-15": "Kestrel", "prod-16": "Titan",
  "prod-17": "PortaView", "prod-18": "Sonata", "prod-19": "Onyx", "prod-20": "Glide",
  "prod-21": "Vault", "prod-22": "Verdant", "prod-23": "Ridge", "prod-24": "Voyager",
  "prod-25": "Cache", "prod-26": "Drift", "prod-27": "Vector", "prod-28": "Silo",
  "prod-29": "Sentry", "prod-30": "Ridge", "prod-31": "Nova", "prod-32": "Orbit",
  "prod-33": "ClearView", "prod-34": "Keycraft", "prod-35": "Pulse", "prod-36": "Arc",
  "prod-37": "LinkPro", "prod-38": "PixelGuard", "prod-39": "Swift", "prod-40": "Halo",
  "prod-41": "Lumen", "prod-42": "Pulse", "prod-43": "Cadence", "prod-44": "Stride",
  "prod-45": "Aura", "prod-46": "Vista", "prod-47": "Chorus", "prod-48": "Sprout",
};

export const products: Product[] = catalog.map((product) => ({
  ...product,
  brand: BRAND_BY_ID[product.id] ?? "TechDrop",
}));

export default products;
