import type { Product } from "../types";

/**
 * The seed catalog: 48 tech products across six departments. Prices, specs and
 * copy are written to be internally consistent — a 2 TB NVMe drive should not
 * cost less than its own cable — because the storefront renders all of it.
 */
const images = (n: number): Product["images"] =>
  [1, 2, 3, 4].map((i) => `https://picsum.photos/seed/techdrop-${n}-${i}/640/640`) as Product["images"];

const catalog: Product[] = [
  {
    id: "prod-01", title: "Ember Mini Smart Speaker", category: "Audio",
    description: "A palm-sized Wi-Fi speaker with room-filling sound, voice assistant support, and multi-room pairing with other Ember speakers.", images: images(1), price: 19.99, rating: 4.2, reviewCount: 1842,
    isPrime: true, isBestSeller: true, isDeal: true, isNew: true,
    priceTier: "budget", discount: { percent: 10, originalPrice: 22.21 },
    features: ["Omnidirectional 5 W driver with a passive bass radiator", "Wi-Fi, Bluetooth and cast-to-group support", "Far-field mic array with a hardware mute"], specifications: { Output: "5 W RMS", Connectivity: "Wi-Fi 802.11ac, Bluetooth 5.3", Dimensions: "9.4 x 9.4 x 12.2 cm", Weight: "540 g" }
  },
  {
    id: "prod-02", title: "Aurora Wireless Headphones", category: "Audio",
    description: "Over-ear wireless headphones with hybrid noise cancellation and a 40-hour battery, tuned for podcasts and long flights.", images: images(2), price: 89.99, rating: 4.4, reviewCount: 3117,
    isPrime: false, isBestSeller: false, isDeal: false, isNew: false,
    priceTier: "mid-range", discount: { percent: 15, originalPrice: 105.87 },
    features: ["Hybrid active noise cancelling with a transparency mode", "40 hours playback; 10 minutes of charging gives 4 hours", "Multipoint pairing keeps a laptop and phone connected"], specifications: { Drivers: "40 mm dynamic", Battery: "40 h with ANC on", Codecs: "SBC, AAC, LDAC", Weight: "268 g" }
  },
  {
    id: "prod-03", title: "PixelView 4K Monitor", category: "Monitors",
    description: "A 27-inch 4K IPS panel with 99% sRGB coverage and a USB-C input that carries video and 65 W of power over one cable.", images: images(3), price: 249.00, rating: 4.5, reviewCount: 964,
    isPrime: true, isBestSeller: false, isDeal: false, isNew: false,
    priceTier: "premium", discount: { percent: 20, originalPrice: 311.25 },
    features: ["3840 x 2160 at 60 Hz on an IPS panel", "USB-C with 65 W power delivery alongside DisplayPort and HDMI", "Height, tilt and pivot adjustment on a quick-release stand"], specifications: { Size: "27 in", Resolution: "3840 x 2160", Panel: "IPS, 350 nits, 1 ms MPRT", Ports: "USB-C 65 W, 2 x HDMI 2.0, DisplayPort 1.4", VESA: "100 x 100 mm" }
  },
  {
    id: "prod-04", title: "Orbit Mechanical Keyboard", category: "Keyboards",
    description: "A hot-swappable 75% mechanical keyboard with pre-lubed linear switches, a gasket mount and dual-mode wireless.", images: images(4), price: 74.99, rating: 4.7, reviewCount: 5208,
    isPrime: false, isBestSeller: false, isDeal: true, isNew: false,
    priceTier: "mid-range", discount: { percent: 25, originalPrice: 99.99 },
    features: ["Hot-swap sockets accept 3- and 5-pin switches", "Gasket-mounted plate with two layers of foam", "2.4 GHz dongle, Bluetooth, or USB-C wired"], specifications: { Layout: "75% (82 keys)", Switches: "Linear, 45 g, pre-lubed", Keycaps: "PBT double-shot", Battery: "4,000 mAh", Backlight: "Per-key RGB" }
  },
  {
    id: "prod-05", title: "Volt USB-C Hub", category: "Accessories",
    description: "A four-port hub that adds USB-A, 4K HDMI and card readers to a single laptop USB-C port.", images: images(5), price: 22.00, rating: 4.3, reviewCount: 12640,
    isPrime: true, isBestSeller: false, isDeal: false, isNew: true,
    priceTier: "budget", discount: { percent: 10, originalPrice: 24.44 },
    features: ["4K@60 Hz HDMI mirroring or extended display", "100 W pass-through charging", "Anodised aluminium shell that acts as a heat sink"], specifications: { Ports: "HDMI 2.0, USB-C data, 2 x USB 3.0, SD + microSD", "Data rate": "5 Gbps per port", Cable: "12 cm braided", Bus: "Powered from the laptop" }
  },
  {
    id: "prod-06", title: "Nimbus Fitness Tracker", category: "Wearables",
    description: "A slim band with continuous heart-rate, blood-oxygen and sleep tracking, and 14 days between charges.", images: images(6), price: 59.95, rating: 4.1, reviewCount: 2470,
    isPrime: false, isBestSeller: true, isDeal: false, isNew: false,
    priceTier: "mid-range", discount: { percent: 15, originalPrice: 70.53 },
    features: ["24/7 heart rate, SpO2 and stress tracking", "20 workout modes with automatic detection", "14-day battery and 5 ATM water resistance"], specifications: { Display: "1.1 in AMOLED", Battery: "14 days typical", Sensors: "Optical HR, SpO2, accelerometer, gyroscope", Water: "5 ATM", Band: "Fits 140-210 mm wrists" }
  },
  {
    id: "prod-07", title: "Luma Monitor Light Bar", category: "Accessories",
    description: "An asymmetric desk light that sits on top of a monitor and lights the keyboard, not the screen.", images: images(7), price: 28.49, rating: 4.6, reviewCount: 4015,
    isPrime: true, isBestSeller: false, isDeal: true, isNew: false,
    priceTier: "budget", discount: { percent: 20, originalPrice: 35.61 },
    features: ["Asymmetric lens keeps glare off the display", "Stepless dimming from 2700 to 6500 K", "Ambient sensor dims the bar with the room"], specifications: { Output: "500 lumens", "Colour temperature": "2700-6500 K", Power: "USB-C, 5 W", Mount: "Spring clip up to 32 mm of bezel" }
  },
  {
    id: "prod-08", title: "Streamline Webcam", category: "Accessories",
    description: "A 4K webcam with dual diffused ring lights and on-device framing, built for long video calls.", images: images(8), price: 89.00, rating: 4.4, reviewCount: 1206,
    isPrime: false, isBestSeller: false, isDeal: false, isNew: false,
    priceTier: "mid-range", discount: { percent: 25, originalPrice: 118.67 },
    features: ["4K/30 or 1080p/60 capture", "Ring lights with three colour temperatures", "Framing and exposure handled on the device, not in the cloud"], specifications: { Sensor: "8.3 MP, 1/2.8 in", "Field of view": "78 degrees diagonal", Microphones: "Dual omni, noise reduced", Privacy: "Slide-over shutter" }
  },
  {
    id: "prod-09", title: "Pocket Power Bank", category: "Accessories",
    description: "A 10,000 mAh cell with 20 W USB-C output that fits in a jacket pocket.", images: images(9), price: 16.99, rating: 4.5, reviewCount: 9310,
    isPrime: true, isBestSeller: false, isDeal: false, isNew: true,
    priceTier: "budget", discount: { percent: 10, originalPrice: 18.88 },
    features: ["20 W USB-C PD and 18 W USB-A output", "Roughly three phone charges from full", "Airline-safe capacity at 37 Wh"], specifications: { Capacity: "10,000 mAh (37 Wh)", Output: "USB-C 20 W PD, USB-A 18 W", Input: "USB-C 18 W", Weight: "210 g" }
  },
  {
    id: "prod-10", title: "Aero Bluetooth Speaker", category: "Audio",
    description: "A waterproof stereo speaker with separate tweeters and 18 hours of playback.", images: images(10), price: 44.95, rating: 4.6, reviewCount: 3780,
    isPrime: false, isBestSeller: false, isDeal: true, isNew: false,
    priceTier: "budget", discount: { percent: 15, originalPrice: 52.88 },
    features: ["True-stereo pair of 45 mm drivers", "IP67 dust and water resistance", "18 hours playback, charges over USB-C"], specifications: { Output: "2 x 10 W", Battery: "18 hours", Water: "IP67", Bluetooth: "5.3 with stereo pairing" }
  },
  {
    id: "prod-11", title: "Beacon 4K Streaming Stick", category: "Accessories",
    description: "A streaming stick that plugs into any HDMI port and adds 4K apps, voice search and a findable remote.", images: images(11), price: 19.99, rating: 4.2, reviewCount: 21540,
    isPrime: true, isBestSeller: true, isDeal: true, isNew: true,
    priceTier: "budget", discount: { percent: 10, originalPrice: 22.21 },
    features: ["4K HDR10+ and Dolby Vision output", "Voice remote with a find-my-remote button", "Wi-Fi 6 and a Bluetooth controller port"], specifications: { Output: "HDMI 2.1, 4K@60", Audio: "Dolby Atmos passthrough", Storage: "8 GB", "Wi-Fi": "802.11ax" }
  },
  {
    id: "prod-12", title: "Tactile 60% Mechanical Keyboard", category: "Keyboards",
    description: "A 61-key board that keeps the whole keyboard inside shoulder width so the mouse stays close.", images: images(12), price: 34.50, rating: 4.5, reviewCount: 2905,
    isPrime: false, isBestSeller: false, isDeal: false, isNew: false,
    priceTier: "budget", discount: { percent: 15, originalPrice: 40.59 },
    features: ["61 keys with layered function and arrow access", "Detachable USB-C cable with left, centre or right exit", "South-facing hot-swap sockets"], specifications: { Layout: "60% (61 keys)", Switches: "Tactile, 50 g", Case: "ABS over a steel plate", Connection: "USB-C wired" }
  },
  {
    id: "prod-13", title: "Apex Ultrawide 34-inch Monitor", category: "Monitors",
    description: "A 34-inch curved 1440p panel at 144 Hz, wide enough to replace a dual-monitor desk.", images: images(13), price: 429.00, rating: 4.6, reviewCount: 812,
    isPrime: true, isBestSeller: false, isDeal: false, isNew: false,
    priceTier: "premium", discount: { percent: 20, originalPrice: 536.25 },
    features: ["3440 x 1440 on a 1000R curve", "144 Hz with Adaptive Sync", "USB-C 90 W docking, KVM switching and picture-by-picture"], specifications: { Size: "34 in curved (1000R)", Resolution: "3440 x 1440", Refresh: "144 Hz, 1 ms MPRT", Ports: "USB-C 90 W, DisplayPort 1.4, 2 x HDMI 2.0, 4-port hub" }
  },
  {
    id: "prod-14", title: "Rivo Noise-Cancelling Headphones", category: "Audio",
    description: "Travel headphones with adaptive cancellation from eight microphones, head-tracked spatial audio and a hard case.", images: images(14), price: 129.99, rating: 4.5, reviewCount: 6433,
    isPrime: false, isBestSeller: false, isDeal: true, isNew: false,
    priceTier: "mid-range", discount: { percent: 25, originalPrice: 173.32 },
    features: ["Adaptive noise cancelling with eight microphones", "Head-tracked spatial audio", "30 hours with ANC, 45 hours without"], specifications: { Battery: "30 h ANC / 45 h off", Charging: "USB-C; 5 minutes gives 4 hours", Weight: "254 g", Included: "Hard case, 3.5 mm cable" }
  },
  {
    id: "prod-15", title: "Kestrel Low-Profile Keyboard", category: "Keyboards",
    description: "A full-size low-profile board with a scissor-like feel and a silent, laptop-style key travel.", images: images(15), price: 69.00, rating: 4.4, reviewCount: 1530,
    isPrime: true, isBestSeller: false, isDeal: false, isNew: true,
    priceTier: "mid-range", discount: { percent: 10, originalPrice: 76.67 },
    features: ["Low-profile switches with 1.5 mm travel", "Full-size layout including a numpad", "Aluminium deck with two-angle feet"], specifications: { Layout: "Full size (104 keys)", Switches: "Low-profile scissor-like", Battery: "Up to 6 months", Connection: "2.4 GHz or Bluetooth" }
  },
  {
    id: "prod-16", title: "Titan 8-Port USB 3.2 Hub", category: "Accessories",
    description: "A powered eight-port hub that stops spinning drives and capture cards from browning out.", images: images(16), price: 59.95, rating: 4.4, reviewCount: 3120,
    isPrime: false, isBestSeller: true, isDeal: false, isNew: false,
    priceTier: "mid-range", discount: { percent: 15, originalPrice: 70.53 },
    features: ["18 W dedicated power supply", "Eight 5 Gbps ports with per-port over-current protection", "One extra 10 Gbps USB-C data port"], specifications: { Ports: "8 x USB-A 3.2, 1 x USB-C 10 Gbps", Power: "18 W external adapter", Housing: "Aluminium", Cable: "1.2 m" }
  },
  {
    id: "prod-17", title: "PortaView 15-inch Portable Monitor", category: "Monitors",
    description: "A 15.6-inch 1080p second screen that runs from a single USB-C cable and weighs under a kilogram.", images: images(17), price: 149.00, rating: 4.3, reviewCount: 1088,
    isPrime: true, isBestSeller: false, isDeal: true, isNew: false,
    priceTier: "mid-range", discount: { percent: 20, originalPrice: 186.25 },
    features: ["One USB-C cable carries both video and power", "1080p IPS with 72% NTSC coverage", "Built-in kickstand and a smart cover that sleeps the panel"], specifications: { Size: "15.6 in", Resolution: "1920 x 1080", Weight: "700 g", Ports: "2 x USB-C, mini HDMI" }
  },
  {
    id: "prod-18", title: "Sonata Desktop Speaker Pair", category: "Audio",
    description: "A compact 2.0 bookshelf pair with a wood cabinet, front bass ports and a knob you can reach.", images: images(18), price: 89.00, rating: 4.5, reviewCount: 1975,
    isPrime: false, isBestSeller: false, isDeal: false, isNew: false,
    priceTier: "mid-range", discount: { percent: 25, originalPrice: 118.67 },
    features: ["Bi-amped tweeter and mid-woofer in each cabinet", "RCA, 3.5 mm and Bluetooth inputs", "Front bass port so the cabinets can sit against a wall"], specifications: { Output: "2 x 24 W peak", Drivers: "1 in silk tweeter, 4 in mid-woofer", Inputs: "RCA, 3.5 mm, Bluetooth 5.0", Cabinet: "MDF with magnetic grilles" }
  },
  {
    id: "prod-19", title: "Onyx Wireless Numeric Keypad", category: "Keyboards",
    description: "A 19-key rechargeable numpad for laptops that never had one.", images: images(19), price: 16.99, rating: 4.4, reviewCount: 4650,
    isPrime: true, isBestSeller: false, isDeal: false, isNew: true,
    priceTier: "budget", discount: { percent: 10, originalPrice: 18.88 },
    features: ["Full 19-key layout with a double-width zero", "Bluetooth or USB-C wired", "Rechargeable cell rated for months of use"], specifications: { Keys: "19", Layout: "Standard numpad", Battery: "Rechargeable over USB-C", Compatibility: "Windows, macOS, ChromeOS" }
  },
  {
    id: "prod-20", title: "Glide Extended Desk Mat", category: "Accessories",
    description: "A 900 mm stitched-edge mat that covers keyboard and mouse in one piece.", images: images(20), price: 24.95, rating: 4.7, reviewCount: 7240,
    isPrime: false, isBestSeller: false, isDeal: true, isNew: false,
    priceTier: "budget", discount: { percent: 15, originalPrice: 29.35 },
    features: ["900 x 400 mm covers the whole desk run", "Non-slip natural rubber base", "Wipe-clean micro-fabric surface"], specifications: { Size: "900 x 400 x 3 mm", Surface: "Micro-fabric", Base: "Natural rubber", Edge: "Stitched" }
  },
  {
    id: "prod-21", title: "Vault 2TB Portable SSD", category: "Storage",
    description: "A pocketable 2 TB NVMe drive that sustains 1,000 MB/s over USB 3.2 Gen 2.", images: images(21), price: 139.00, rating: 4.7, reviewCount: 8915,
    isPrime: true, isBestSeller: true, isDeal: true, isNew: true,
    priceTier: "mid-range", discount: { percent: 10, originalPrice: 154.44 },
    features: ["Up to 1,000 MB/s sequential reads", "Hardware AES-256 encryption with a password app", "Two-metre drop-rated rubberised shell"], specifications: { Capacity: "2 TB", Interface: "USB-C 3.2 Gen 2", Speed: "1,000 MB/s read, 940 MB/s write", Security: "AES-256 hardware" }
  },
  {
    id: "prod-22", title: "Verdant 27-inch Studio Display", category: "Monitors",
    description: "A 27-inch 5K reference display with matte lamination, six speakers and a Thunderbolt 4 hub.", images: images(22), price: 449.00, rating: 4.6, reviewCount: 640,
    isPrime: false, isBestSeller: false, isDeal: false, isNew: false,
    priceTier: "premium", discount: { percent: 15, originalPrice: 528.24 },
    features: ["5120 x 2880 at 218 pixels per inch", "Factory-calibrated P3 colour with an ambient light sensor", "Thunderbolt 4 docking with 96 W charging"], specifications: { Size: "27 in", Resolution: "5120 x 2880", Colour: "P3 wide gamut, 600 nits", Ports: "Thunderbolt 4, USB-C, 2 x USB-A" }
  },
  {
    id: "prod-23", title: "Ridge Laptop Privacy Screen", category: "Accessories",
    description: "A micro-louvered filter that narrows viewing angles so the seat beside you sees nothing.", images: images(23), price: 39.99, rating: 4.2, reviewCount: 1410,
    isPrime: true, isBestSeller: false, isDeal: false, isNew: false,
    priceTier: "budget", discount: { percent: 20, originalPrice: 49.99 },
    features: ["Blocks side view beyond 30 degrees", "Matte side reduces glare from overhead lights", "Attaches with removable adhesive tabs or a slide-on frame"], specifications: { Fits: "15.6 in 16:9 laptops", "Privacy angle": "30 degrees each side", Finish: "Matte anti-glare", Thickness: "0.5 mm" }
  },
  {
    id: "prod-24", title: "Voyager Ergonomic Split Keyboard", category: "Keyboards",
    description: "A tented, split board that keeps wrists straight, with re-programmable layers stored on the keyboard.", images: images(24), price: 119.99, rating: 4.3, reviewCount: 1120,
    isPrime: false, isBestSeller: false, isDeal: true, isNew: false,
    priceTier: "mid-range", discount: { percent: 25, originalPrice: 159.99 },
    features: ["Separate halves with adjustable tenting", "Per-key remapping saved on the device", "Palm rests and a negative-tilt kit included"], specifications: { Layout: "Split ergonomic", Switches: "Low-profile tactile", Connection: "3 x Bluetooth or USB-C", Battery: "90 hours" }
  },
  {
    id: "prod-25", title: "Cache 256GB USB-C Flash Drive", category: "Storage",
    description: "A dual-connector drive with USB-C on one end and USB-A on the other, for moving files between old and new machines.", images: images(25), price: 22.00, rating: 4.4, reviewCount: 5830,
    isPrime: true, isBestSeller: false, isDeal: false, isNew: true,
    priceTier: "budget", discount: { percent: 10, originalPrice: 24.44 },
    features: ["USB-C and USB-A connectors, no adapter needed", "Up to 200 MB/s reads", "Metal swivel body with a keyring loop"], specifications: { Capacity: "256 GB", Interface: "USB 3.2 Gen 1", Speed: "200 MB/s read", Body: "Zinc alloy swivel" }
  },
  {
    id: "prod-26", title: "Drift 1TB NVMe Enclosure", category: "Storage",
    description: "A tool-free M.2 case that turns a spare NVMe drive into a USB-C solid state drive.", images: images(26), price: 29.99, rating: 4.4, reviewCount: 2760,
    isPrime: false, isBestSeller: true, isDeal: false, isNew: false,
    priceTier: "budget", discount: { percent: 15, originalPrice: 35.28 },
    features: ["Tool-free latch, no screws required", "10 Gbps USB 3.2 Gen 2 bridge", "Aluminium body with a thermal pad included"], specifications: { Supports: "M.2 2230-2280 NVMe", Interface: "USB-C 10 Gbps", Included: "USB-C cable, thermal pad, sleeve", Capacity: "1 TB drive installed" }
  },
  {
    id: "prod-27", title: "Vector 4-Port KVM Switch", category: "Accessories",
    description: "One keyboard, mouse and monitor shared across four computers at the press of a button.", images: images(27), price: 89.00, rating: 4.4, reviewCount: 1320,
    isPrime: true, isBestSeller: false, isDeal: true, isNew: false,
    priceTier: "mid-range", discount: { percent: 20, originalPrice: 111.25 },
    features: ["Four HDMI computers on one display up to 4K@60", "USB 3.0 hub keeps peripherals attached while switching", "Button, desktop hotkey and IR remote control"], specifications: { Ports: "4 x HDMI out, 4 x USB-B upstream, 2 x USB-A downstream", Resolution: "4K@60 Hz", Switching: "Under 0.1 s", Included: "4 x USB and 4 x HDMI cables" }
  },
  {
    id: "prod-28", title: "Silo 4TB Desktop Hard Drive", category: "Storage",
    description: "A quiet 4 TB desktop drive for backups and media archives, with scheduled sync software.", images: images(28), price: 89.00, rating: 4.5, reviewCount: 6120,
    isPrime: false, isBestSeller: false, isDeal: false, isNew: false,
    priceTier: "mid-range", discount: { percent: 25, originalPrice: 118.67 },
    features: ["4 TB in a 3.5-inch desktop enclosure", "Idle noise below 20 dBA", "Backup and encryption software included"], specifications: { Capacity: "4 TB", Interface: "USB 3.2 Gen 1", Rotation: "5,900 rpm", Included: "1.5 m USB-C cable, power adapter" }
  },
  {
    id: "prod-29", title: "Sentry 24-inch Privacy Monitor", category: "Monitors",
    description: "A 24-inch display with built-in privacy switching that blanks the screen to anyone off-axis, no clip-on filter.", images: images(29), price: 219.00, rating: 4.3, reviewCount: 470,
    isPrime: true, isBestSeller: false, isDeal: false, isNew: true,
    priceTier: "premium", discount: { percent: 10, originalPrice: 243.33 },
    features: ["One-button privacy mode at 30 degrees off-axis", "1080p IPS behind a hard-coat anti-glare front", "Height-adjustable stand with USB-C docking"], specifications: { Size: "23.8 in", Resolution: "1920 x 1080", Privacy: "Electronically switched", Ports: "USB-C 65 W, HDMI, VGA, 4-port hub" }
  },
  {
    id: "prod-30", title: "Ridge USB-C Docking Station", category: "Accessories",
    description: "A desk dock that turns one laptop cable into dual displays, wired networking and 100 W charging.", images: images(30), price: 149.00, rating: 4.5, reviewCount: 3040,
    isPrime: false, isBestSeller: false, isDeal: true, isNew: false,
    priceTier: "mid-range", discount: { percent: 15, originalPrice: 175.29 },
    features: ["Dual 4K@60 over HDMI and DisplayPort", "Gigabit Ethernet and 100 W pass-through power", "Two USB-A 10 Gbps ports plus SD and microSD readers"], specifications: { Video: "2 x 4K@60 (HDMI + DisplayPort)", Network: "Gigabit Ethernet", Power: "100 W pass-through, 180 W adapter included", Body: "Aluminium with a 10 cm riser" }
  },
  {
    id: "prod-31", title: "Nova Wireless Mouse", category: "Accessories",
    description: "A quiet-click ambidextrous mouse with a wheel that free-spins through long documents.", images: images(31), price: 19.99, rating: 4.4, reviewCount: 18720,
    isPrime: true, isBestSeller: true, isDeal: true, isNew: true,
    priceTier: "budget", discount: { percent: 10, originalPrice: 22.21 },
    features: ["Silenced switches and a quiet scroll wheel", "2.4 GHz dongle or Bluetooth", "Eight-month battery on a single AA"], specifications: { Buttons: "6", Sensor: "1,600 DPI optical", Battery: "1 x AA, about 8 months", Weight: "98 g" }
  },
  {
    id: "prod-32", title: "Orbit Laptop Stand", category: "Accessories",
    description: "An aluminium stand that lifts a laptop to eye level and leaves the underside clear for airflow.", images: images(32), price: 34.50, rating: 4.6, reviewCount: 5410,
    isPrime: false, isBestSeller: false, isDeal: false, isNew: false,
    priceTier: "budget", discount: { percent: 15, originalPrice: 40.59 },
    features: ["Six height settings for 11 to 17 inch laptops", "Open back keeps the intake vents unobstructed", "Folds flat to 15 mm for a bag"], specifications: { Fits: "11-17.3 in laptops", Load: "10 kg", Material: "6061 aluminium", Folded: "15 mm thick" }
  },
  {
    id: "prod-33", title: "ClearView 1080p Monitor", category: "Monitors",
    description: "A 24-inch 1080p office display with a 100 Hz panel and both HDMI and VGA on the back.", images: images(33), price: 109.99, rating: 4.4, reviewCount: 7860,
    isPrime: true, isBestSeller: false, isDeal: false, isNew: false,
    priceTier: "mid-range", discount: { percent: 20, originalPrice: 137.49 },
    features: ["100 Hz refresh over HDMI or DisplayPort", "Flicker-free backlight with a low-blue mode", "Tilt stand, VESA adaptable"], specifications: { Size: "23.8 in", Resolution: "1920 x 1080", Panel: "IPS, 250 nits, 100 Hz", Ports: "HDMI 1.4, DisplayPort 1.2, VGA" }
  },
  {
    id: "prod-34", title: "Keycraft Mechanical Keyboard", category: "Keyboards",
    description: "A tenkeyless board with a volume knob, sound-dampening foam and a detachable braided cable.", images: images(34), price: 74.99, rating: 4.6, reviewCount: 2180,
    isPrime: false, isBestSeller: false, isDeal: true, isNew: false,
    priceTier: "mid-range", discount: { percent: 25, originalPrice: 99.99 },
    features: ["Rotary knob mapped to volume out of the box", "Two layers of case foam for a deeper typing sound", "Full N-key rollover with per-key RGB"], specifications: { Layout: "TKL (87 keys)", Switches: "Tactile, 55 g", Keycaps: "PBT dye-sub", Cable: "1.8 m braided USB-C" }
  },
  {
    id: "prod-35", title: "Pulse USB Microphone", category: "Audio",
    description: "A cardioid condenser mic for streaming and calls, with a gain dial and headphone monitoring.", images: images(35), price: 49.00, rating: 4.6, reviewCount: 4220,
    isPrime: true, isBestSeller: false, isDeal: false, isNew: true,
    priceTier: "budget", discount: { percent: 10, originalPrice: 54.44 },
    features: ["Cardioid pickup rejects keyboard noise", "On-board gain dial and mute button", "Zero-latency headphone monitoring at 24-bit/96 kHz"], specifications: { Pattern: "Cardioid", Resolution: "24-bit / 96 kHz", Mount: "Desktop stand with a 5/8 in thread", Outputs: "USB-C, 3.5 mm headphone" }
  },
  {
    id: "prod-36", title: "Arc Laptop Backpack", category: "Accessories",
    description: "A clamshell travel pack with a padded 16-inch laptop sleeve, luggage pass-through and a bottle pocket.", images: images(36), price: 59.95, rating: 4.5, reviewCount: 6940,
    isPrime: false, isBestSeller: true, isDeal: false, isNew: false,
    priceTier: "mid-range", discount: { percent: 15, originalPrice: 70.53 },
    features: ["Padded sleeve for laptops up to 16 inches", "TSA-friendly clamshell opening", "Luggage pass-through and a side umbrella pocket"], specifications: { Capacity: "24 L", Fits: "Up to 16 in laptop", Fabric: "900D recycled polyester, water repellent", Weight: "1.1 kg" }
  },
  {
    id: "prod-37", title: "LinkPro Ethernet Adapter", category: "Accessories",
    description: "A USB-C to gigabit adapter for laptops without a network port, with a USB-A port behind it.", images: images(37), price: 19.99, rating: 4.4, reviewCount: 3510,
    isPrime: true, isBestSeller: false, isDeal: true, isNew: false,
    priceTier: "budget", discount: { percent: 20, originalPrice: 24.99 },
    features: ["Gigabit Ethernet over USB 3.0", "Pass-through USB-A so you do not lose a port", "Driver-free on macOS, Windows and ChromeOS"], specifications: { Network: "10/100/1000 Mbps", Interface: "USB-C 3.0", Extra: "USB-A 3.0 pass-through", Cable: "15 cm" }
  },
  {
    id: "prod-38", title: "PixelGuard Webcam", category: "Accessories",
    description: "A 4K webcam with a physical lens cover and an infrared sensor that pauses recording when you leave.", images: images(38), price: 89.00, rating: 4.3, reviewCount: 1640,
    isPrime: false, isBestSeller: false, isDeal: false, isNew: false,
    priceTier: "mid-range", discount: { percent: 25, originalPrice: 118.67 },
    features: ["4K/30 with HDR and auto-exposure", "Physical cover plus presence detection", "Dual noise-cancelling microphones"], specifications: { Sensor: "8 MP, 1/2.5 in", "Field of view": "90 degrees with distortion correction", Privacy: "Cover plus IR presence detect", Mount: "Clip and 1/4 in tripod" }
  },
  {
    id: "prod-39", title: "Swift External SSD", category: "Storage",
    description: "A 1 TB pocket SSD that edits footage straight from the drive over USB 3.2 Gen 2.", images: images(39), price: 79.99, rating: 4.6, reviewCount: 5120,
    isPrime: true, isBestSeller: false, isDeal: false, isNew: true,
    priceTier: "mid-range", discount: { percent: 10, originalPrice: 88.88 },
    features: ["1 TB in a credit-card-sized shell", "Sustained writes above 800 MB/s", "IP55 dust and water resistance"], specifications: { Capacity: "1 TB", Interface: "USB-C 3.2 Gen 2", Speed: "1,050 MB/s read", Durability: "IP55, 2 m drop rating" }
  },
  {
    id: "prod-40", title: "Halo Tenkeyless Keyboard", category: "Keyboards",
    description: "A quiet TKL membrane board with spill drainage channels and a wrist-rest-shaped base.", images: images(40), price: 44.99, rating: 4.3, reviewCount: 8240,
    isPrime: true, isBestSeller: true, isDeal: true, isNew: true,
    priceTier: "budget", discount: { percent: 10, originalPrice: 49.99 },
    features: ["Whisper-quiet membrane switches", "Drainage channels make it spill resistant", "Tenkeyless layout saves 12 cm of desk"], specifications: { Layout: "TKL (87 keys)", Switches: "Membrane, low noise", Cable: "1.8 m USB-A", Rating: "IP32 spill resistant" }
  },
  {
    id: "prod-41", title: "Lumen Color-Grading Monitor", category: "Monitors",
    description: "A 32-inch 4K reference monitor with a mini-LED backlight and a per-unit factory calibration report.", images: images(41), price: 699.00, rating: 4.7, reviewCount: 310,
    isPrime: false, isBestSeller: false, isDeal: false, isNew: false,
    priceTier: "premium", discount: { percent: 15, originalPrice: 822.35 },
    features: ["Mini-LED backlight with 1,152 dimming zones", "99% DCI-P3 with a Delta E under 2 report", "Hardware calibration and a 16-bit 3D LUT"], specifications: { Size: "32 in", Resolution: "3840 x 2160", Colour: "DCI-P3 99%, Delta E < 2", Backlight: "Mini-LED, 1,152 zones, 1,200 nits peak" }
  },
  {
    id: "prod-42", title: "Pulse Smartwatch S2", category: "Wearables",
    description: "A stainless smartwatch with ECG, blood oxygen and a two-week battery on the always-off display.", images: images(42), price: 249.00, rating: 4.5, reviewCount: 3860,
    isPrime: true, isBestSeller: false, isDeal: false, isNew: false,
    priceTier: "premium", discount: { percent: 20, originalPrice: 311.25 },
    features: ["ECG and SpO2 sensors with on-device history", "AMOLED display under a sapphire crystal", "14-day battery, 7 days with always-on"], specifications: { Case: "44 mm stainless steel", Display: "1.4 in AMOLED, sapphire", Battery: "14 days typical", Water: "5 ATM plus IP68" }
  },
  {
    id: "prod-43", title: "Cadence Open-Ear Earbuds", category: "Audio",
    description: "Air-conduction earbuds that sit outside the canal so you keep hearing traffic and colleagues.", images: images(43), price: 74.99, rating: 4.3, reviewCount: 2050,
    isPrime: false, isBestSeller: false, isDeal: true, isNew: false,
    priceTier: "mid-range", discount: { percent: 25, originalPrice: 99.99 },
    features: ["Open-ear air conduction, nothing in the canal", "IPX5 sweat resistance for runs", "28 hours total with the charging case"], specifications: { Design: "Open-ear air conduction", Battery: "7 h buds, 28 h with case", Water: "IPX5", Codecs: "SBC, AAC" }
  },
  {
    id: "prod-44", title: "Stride GPS Running Watch", category: "Wearables",
    description: "A multisport watch with dual-band GPS, training-load metrics and a 30-day battery.", images: images(44), price: 279.00, rating: 4.6, reviewCount: 4470,
    isPrime: true, isBestSeller: false, isDeal: false, isNew: true,
    priceTier: "premium", discount: { percent: 10, originalPrice: 310.00 },
    features: ["Dual-band GPS holds a track between buildings", "Training load, recovery and sleep scoring", "30 days in watch mode, 25 hours in full GPS"], specifications: { Case: "46 mm fibre-reinforced polymer", Display: "1.3 in transflective MIP", Battery: "30 days watch / 25 h GPS", Water: "5 ATM" }
  },
  {
    id: "prod-45", title: "Aura Sleep Ring", category: "Wearables",
    description: "A titanium ring that tracks sleep stages and skin temperature without a screen on your wrist.", images: images(45), price: 299.00, rating: 4.2, reviewCount: 1780,
    isPrime: false, isBestSeller: true, isDeal: false, isNew: false,
    priceTier: "premium", discount: { percent: 15, originalPrice: 351.76 },
    features: ["Infrared photoplethysmography at the finger", "Skin-temperature trends for recovery and cycle insights", "Seven-day battery, charging case adds four weeks"], specifications: { Material: "Titanium with a silicone liner", Sensors: "PPG, temperature, accelerometer", Battery: "7 days, case adds 4 weeks", Water: "10 ATM" }
  },
  {
    id: "prod-46", title: "Vista Smart Glasses", category: "Wearables",
    description: "Everyday frames with open speakers, a 12 MP camera and a voice-assistant button on the temple.", images: images(46), price: 199.00, rating: 4.0, reviewCount: 940,
    isPrime: true, isBestSeller: false, isDeal: true, isNew: false,
    priceTier: "premium", discount: { percent: 20, originalPrice: 248.75 },
    features: ["12 MP wide camera with a recording indicator light", "Five-microphone array with directional audio", "Prescription-ready frames"], specifications: { Camera: "12 MP ultra-wide", Audio: "Open-ear speakers, 5 microphones", Battery: "6 h mixed use, 32 h with the case", Weight: "48 g" }
  },
  {
    id: "prod-47", title: "Chorus Conference Speakerphone", category: "Audio",
    description: "A puck speakerphone with eight microphones that covers a six-metre table without anyone leaning in.", images: images(47), price: 89.00, rating: 4.5, reviewCount: 1260,
    isPrime: false, isBestSeller: false, isDeal: false, isNew: false,
    priceTier: "mid-range", discount: { percent: 25, originalPrice: 118.67 },
    features: ["Eight-microphone array with a 6 m pickup radius", "Full duplex with acoustic echo cancellation", "USB-C and Bluetooth can join the same call"], specifications: { Microphones: "8 MEMS, 6 m radius", Speaker: "2 W full-range", Battery: "16 hours of talk time", Connections: "USB-C, Bluetooth 5.1, 3.5 mm" }
  },
  {
    id: "prod-48", title: "Sprout Kids Smartwatch", category: "Wearables",
    description: "A chunky kids watch with a step counter, class-time lock mode and an SOS button that calls two contacts.", images: images(48), price: 49.99, rating: 4.3, reviewCount: 3320,
    isPrime: true, isBestSeller: false, isDeal: false, isNew: true,
    priceTier: "budget", discount: { percent: 10, originalPrice: 55.54 },
    features: ["SOS button dials two saved contacts", "Class-time mode silences the screen and blocks input", "Swim-safe case with a replaceable strap"], specifications: { Display: "1.4 in TFT", Battery: "5 days typical", Water: "IP68 swim safe", Controls: "SOS plus two side buttons" }
  },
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
