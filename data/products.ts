import type { Product } from "../types";

/**
 * The seed catalog: 48 tech products across six departments. Prices, specs and
 * copy are written to be internally consistent — a 2 TB NVMe drive should not
 * cost less than its own cable — because the storefront renders all of it.
 */
/**
 * Subject photography, four views per product, served from Unsplash's public CDN
 * (no API key needed for direct photo URLs). Every id below appears exactly once
 * in the whole catalog, so no two products share an image in a category or out of
 * one, and each product's first image shows that product's own kind of device.
 */
const PHOTOS: Record<number, readonly string[]> = {
  1: ["photo-1608043152269-423dbba4e7e1", "photo-1589256469067-ea99122bbdc4", "photo-1589003077984-894e133dabab", "photo-1582978571763-2d039e56f0c3"],
  2: ["photo-1505740420928-5e560c06d30e", "photo-1618366712010-f4ae9c647dcb", "photo-1546435770-a3e426bf472b", "photo-1545127398-14699f92334b"],
  3: ["photo-1527443224154-c4a3942d3acf", "photo-1587831990711-23ca6441447b", "photo-1551739440-5dd934d3a94a", "photo-1547658718-1cdaa0852790"],
  4: ["photo-1618384887929-16ec33fab9ef", "photo-1547394765-185e1e68f34e", "photo-1635987391914-cb84b567e68f", "photo-1632079003110-d694908500da"],
  5: ["photo-1760376789487-994070337c76", "photo-1616578273461-3a99ce422de6", "photo-1616578273577-5d54546f4dec", "photo-1616578781650-cd818fa41e57"],
  6: ["photo-1576243345690-4e4b79b63288", "photo-1620213391117-0d169a917221", "photo-1434494878577-86c23bcb06b9", "photo-1690016424217-03f4d9427a6a"],
  7: ["photo-1648891617063-750934fc39be", "photo-1621288698258-f76aa9fd2186", "photo-1616763355548-1b606f439f86", "photo-1588200908342-23b585c03e26"],
  8: ["photo-1588196749597-9ff075ee6b5b", "photo-1623949556303-b0d17d198863", "photo-1614588876378-b2ffa4520c22", "photo-1726127461372-547b9ffa4236"],
  9: ["photo-1736516434209-51ece1006788", "photo-1644571669391-c0b48363abed", "photo-1635861321688-b63d28749a82", "photo-1596207891316-23851be3cc20"],
  10: ["photo-1529359744902-86b2ab9edaea", "photo-1507878566509-a0dbe19677a5", "photo-1589001181560-a8df1800e501", "photo-1547052178-7f2c5a20c332"],
  11: ["photo-1560169897-fc0cdbdfa4d5", "photo-1646861039459-fd9e3aabf3fb", "photo-1692188071339-2825a8a997f1", "photo-1584905066893-7d5c142ba4e1"],
  12: ["photo-1538481199705-c710c4e965fc", "photo-1696710257827-75e2e5954059", "photo-1544652478-6653e09f18a2", "photo-1637243218672-d338945efdf7"],
  13: ["photo-1551645120-d70bfe84c826", "photo-1703628115946-21c57c659604", "photo-1673740332427-da819425c9ff", "photo-1703628207663-6ebe1876cec9"],
  14: ["photo-1613040809024-b4ef7ba99bc3", "photo-1583394838336-acd977736f90", "photo-1641048930621-ab5d225ae5b0", "photo-1585298723682-7115561c51b7"],
  15: ["photo-1529236183275-4fdcf2bc987e", "photo-1560762484-813fc97650a0", "photo-1598662779094-110c2bad80b5", "photo-1560457079-9a6532ccb118"],
  16: ["photo-1760376789478-c1023d2dc007", "photo-1788959021344-1b88df1f3864", "photo-1764862481439-1fac0dec943a", "photo-1760348213270-7cd00b8c3405"],
  17: ["photo-1645685491865-42a4fbbc9912", "photo-1583665842752-e26e86a5f1ba", "photo-1774915294271-1461854f82d8", "photo-1774915294207-a4284bc5cef7"],
  18: ["photo-1545454675-3531b543be5d", "photo-1609702847389-b8aec1b0b929", "photo-1585605109191-03cc36051fcb", "photo-1701982095825-910a0dc8894a"],
  19: ["photo-1660029758031-8f3c9cff13e2", "photo-1562319926-4dbdecfa9962", "photo-1623949589455-002491ae85e1", "photo-1561112079-2c3226d9c559"],
  20: ["photo-1629317422263-9317e911014a", "photo-1650394923482-a0d03ffb2512", "photo-1720129002834-d873849518fc", "photo-1702561667800-2c49b0182229"],
  21: ["photo-1628557118391-56cd62c9f2cb", "photo-1628557119555-fb3d687cc310", "photo-1756836857608-16c9213c1d3c", "photo-1725085815038-279c8139c8a4"],
  22: ["photo-1666771410003-8437c4781d49", "photo-1545665277-5937489579f2", "photo-1590212151175-e58edd96185b", "photo-1691480195680-144318cfa695"],
  23: ["photo-1496181133206-80ce9b88a853", "photo-1541807084-5c52b6b3adef", "photo-1525547719571-a2d4ac8945e2", "photo-1491466424936-e304919aada7"],
  24: ["photo-1618586810102-aaa7049200c0", "photo-1651248340514-f5822cb997c2", "photo-1652850494316-3d30b01debca", "photo-1605640194493-44894a08b57d"],
  25: ["photo-1587145820098-23e484e69816", "photo-1551818014-7c8ace9c1b5c", "photo-1477949331575-2763034b5fb5", "photo-1589447388175-ac47d31be950"],
  26: ["photo-1531492746076-161ca9bcad58", "photo-1597852074816-d933c7d2b988", "photo-1601737487795-dab272f52420", "photo-1581725645226-92ad3b4c16d8"],
  27: ["photo-1663932210347-164a05ed0ccd", "photo-1594915440248-1e419eba6611", "photo-1548544027-1a96c4c24c7a", "photo-1554098415-4052459dc340"],
  28: ["photo-1703756291643-df456ffc8079", "photo-1703319952940-ec62d23def39", "photo-1589995186011-a7b485edc4bf", "photo-1613826591816-1b80e944fc2d"],
  29: ["photo-1585792180666-f7347c490ee2", "photo-1666771410140-0573b232426e", "photo-1494173853739-c21f58b16055", "photo-1527443195645-1133f7f28990"],
  30: ["photo-1619459072761-496c0812331b", "photo-1662553739062-3c2570008adc", "photo-1615086169217-83e1c06c9f4f", "photo-1760462787860-e2b245ed55ed"],
  31: ["photo-1527864550417-7fd91fc51a46", "photo-1615663245857-ac93bb7c39e7", "photo-1527814050087-3793815479db", "photo-1658070429465-848c0796abf3"],
  32: ["photo-1623251606108-512c7c4a3507", "photo-1629317480826-910f729d1709", "photo-1575399545768-5f1840c1312d", "photo-1623567238235-940ff1311da7"],
  33: ["photo-1517059224940-d4af9eec41b7", "photo-1570485071395-29b575ea3b4e", "photo-1655000278839-b7d7b11251c5", "photo-1534972195531-d756b9bfa9f2"],
  34: ["photo-1601445638532-3c6f6c3aa1d6", "photo-1595044426077-d36d9236d54a", "photo-1625130694338-4110ba634e59", "photo-1589578228447-e1a4e481c6c8"],
  35: ["photo-1660631228116-b3643559f611", "photo-1588800347304-ec7e6f353327", "photo-1660832458429-526d0601054f", "photo-1615821430614-3d7d2685e2f2"],
  36: ["photo-1553062407-98eeb64c6a62", "photo-1622560480654-d96214fdc887", "photo-1622560480605-d83c853bc5c3", "photo-1509762774605-f07235a08f1f"],
  37: ["photo-1683322499436-f4383dd59f5a", "photo-1544197150-b99a580bb7a8", "photo-1691435828932-911a7801adfb", "photo-1591808216268-ce0b82787efe"],
  38: ["photo-1713946598377-891884fa90de", "photo-1636569826709-8e07f6104992", "photo-1622750342107-4b60e2704157", "photo-1629429407756-446d66f5b24e"],
  39: ["photo-1659540190941-66606ec13ca6", "photo-1779896412305-638de9b07d8a", "photo-1624895608078-e9f564cbe3fa", "photo-1659543038895-4c873e8b9a55"],
  40: ["photo-1626958390898-162d3577f293", "photo-1558050032-160f36233a07", "photo-1602025882379-e01cf08baa51", "photo-1626958390943-a70309376444"],
  41: ["photo-1666771410333-3457e9603dd4", "photo-1611648694931-1aeda329f9da", "photo-1527800792452-506aacb2101f", "photo-1534423861386-85a16f5d13fd"],
  42: ["photo-1579586337278-3befd40fd17a", "photo-1660844817855-3ecc7ef21f12", "photo-1546868871-7041f2a55e12", "photo-1508685096489-7aacd43bd3b1"],
  43: ["photo-1572569511254-d8f925fe2cbb", "photo-1606841837239-c5a1a4a07af7", "photo-1606741965326-cb990ae01bb2", "photo-1606220588913-b3aacb4d2f46"],
  44: ["photo-1692261080237-f09795811d7c", "photo-1694747660463-2d5ab46625d1", "photo-1434494745656-1aea7daa8f6f", "photo-1748280621226-91f9530fc329"],
  45: ["photo-1651752090085-50375d90bf8b", "photo-1744697307482-0f55e2e0c1b6", "photo-1746280978271-1ef1a2d9447f", "photo-1760088348194-a5ac70a8aa9f"],
  46: ["photo-1483412468200-72182dbbc544", "photo-1572635196237-14b3f281503f", "photo-1562330744-0e81c1e9dd88", "photo-1443934732608-9de53a872e32"],
  47: ["photo-1519558260268-cde7e03a0152", "photo-1485211177140-aa3b17a0c7b6", "photo-1633431577706-595c31e64d50", "photo-1534949752991-a065b0f5dfaa"],
  48: ["photo-1637160151663-a410315e4e75", "photo-1624096104992-9b4fa3a279dd", "photo-1617043983671-adaadcaa2460", "photo-1434493789847-2f02dc6ca35d"],
};

const images = (n: number): Product["images"] =>
  PHOTOS[n].map((id) => `https://images.unsplash.com/${id}?w=640&h=640&fit=crop&q=80`) as Product["images"];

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
