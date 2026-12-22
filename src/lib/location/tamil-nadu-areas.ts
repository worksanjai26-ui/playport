/**
 * Areas and towns across Tamil Nadu with their PIN code and a rough centre point, for the venue
 * address picker. Picking one fills the PIN code and the map position, so owners never type
 * coordinates. Chennai has the most detail for now (testing starts there); every district has its
 * main town, and the big cities have their main areas.
 */
export interface Area {
  /** The area or town, e.g. "Gandhipuram" or "Pollachi". */
  name: string;
  /** The city it belongs to, saved as the venue's city: "Coimbatore" for Gandhipuram, "Pollachi" for Pollachi. */
  city: string;
  pin: string;
  lat: number;
  lng: number;
  /** District, for towns that are their own city, so the list can say "Coimbatore district". */
  district?: string;
  /** Other spellings people type: "Trichy", "Tuticorin", "Kovai". */
  aka?: string[];
}

export const STATE = "Tamil Nadu";

const a = (name: string, city: string, pin: string, lat: number, lng: number, district?: string, aka?: string[]): Area => ({
  name,
  city,
  pin,
  lat,
  lng,
  ...(district ? { district } : {}),
  ...(aka ? { aka } : {}),
});

export const TAMIL_NADU_AREAS: Area[] = [
  a("Adyar", "Chennai", "600020", 13.0012, 80.2565),
  a("Alandur", "Chennai", "600016", 12.9975, 80.2006),
  a("Alwarpet", "Chennai", "600018", 13.0339, 80.2546),
  a("Ambattur", "Chennai", "600053", 13.1143, 80.1548),
  a("Aminjikarai", "Chennai", "600029", 13.0702, 80.2245),
  a("Anna Nagar", "Chennai", "600040", 13.085, 80.2101),
  a("Arumbakkam", "Chennai", "600106", 13.0723, 80.2096),
  a("Ashok Nagar", "Chennai", "600083", 13.0359, 80.2109),
  a("Avadi", "Chennai", "600054", 13.1147, 80.1098),
  a("Ayanavaram", "Chennai", "600023", 13.0975, 80.2296),
  a("Besant Nagar", "Chennai", "600090", 13.0002, 80.2668),
  a("Chetpet", "Chennai", "600031", 13.0714, 80.2417),
  a("Chromepet", "Chennai", "600044", 12.9516, 80.1462),
  a("Egmore", "Chennai", "600008", 13.0732, 80.2609),
  a("Ekkattuthangal", "Chennai", "600032", 13.0185, 80.2059),
  a("Guindy", "Chennai", "600032", 13.0067, 80.2206),
  a("Injambakkam", "Chennai", "600115", 12.9165, 80.2482),
  a("K.K. Nagar", "Chennai", "600078", 13.0409, 80.1991),
  a("Karapakkam", "Chennai", "600097", 12.9177, 80.2296),
  a("Kelambakkam", "Chennai", "603103", 12.7869, 80.2196),
  a("Kilpauk", "Chennai", "600010", 13.0827, 80.2415),
  a("Kodambakkam", "Chennai", "600024", 13.0521, 80.2255),
  a("Kolathur", "Chennai", "600099", 13.1238, 80.2123),
  a("Kotturpuram", "Chennai", "600085", 13.0172, 80.2431),
  a("Kovilambakkam", "Chennai", "600117", 12.9404, 80.1856),
  a("Koyambedu", "Chennai", "600107", 13.0694, 80.1948),
  a("Madhavaram", "Chennai", "600060", 13.1488, 80.2306),
  a("Madipakkam", "Chennai", "600091", 12.9623, 80.1986),
  a("Medavakkam", "Chennai", "600100", 12.9171, 80.1923),
  a("Mogappair", "Chennai", "600037", 13.0837, 80.1755),
  a("Mugalivakkam", "Chennai", "600125", 13.0213, 80.1611),
  a("Mylapore", "Chennai", "600004", 13.0339, 80.2619),
  a("Nanganallur", "Chennai", "600061", 12.9807, 80.1882),
  a("Navalur", "Chennai", "600130", 12.8459, 80.2265),
  a("Neelankarai", "Chennai", "600115", 12.9496, 80.2592),
  a("Nesapakkam", "Chennai", "600078", 13.0377, 80.1907),
  a("Nungambakkam", "Chennai", "600034", 13.0569, 80.2425),
  a("Padi", "Chennai", "600050", 13.0975, 80.1851),
  a("Palavakkam", "Chennai", "600041", 12.9589, 80.2566),
  a("Pallavaram", "Chennai", "600043", 12.9675, 80.1491),
  a("Pallikaranai", "Chennai", "600100", 12.9352, 80.2137),
  a("Perambur", "Chennai", "600011", 13.1165, 80.2329),
  a("Perungudi", "Chennai", "600096", 12.9654, 80.2461),
  a("Porur", "Chennai", "600116", 13.0382, 80.1565),
  a("Purasawalkam", "Chennai", "600007", 13.0881, 80.2526),
  a("Ramapuram", "Chennai", "600089", 13.0317, 80.1764),
  a("Royapettah", "Chennai", "600014", 13.0545, 80.2642),
  a("Royapuram", "Chennai", "600013", 13.1137, 80.2954),
  a("Saidapet", "Chennai", "600015", 13.0213, 80.2231),
  a("Selaiyur", "Chennai", "600073", 12.9093, 80.1418),
  a("Sholinganallur", "Chennai", "600119", 12.901, 80.2279),
  a("Siruseri", "Chennai", "603103", 12.8256, 80.2186),
  a("T. Nagar", "Chennai", "600017", 13.0418, 80.2341),
  a("Tambaram", "Chennai", "600045", 12.9249, 80.1),
  a("Teynampet", "Chennai", "600018", 13.0405, 80.2503),
  a("Thiruvanmiyur", "Chennai", "600041", 12.983, 80.2594),
  a("Thiruvottiyur", "Chennai", "600019", 13.1643, 80.3001),
  a("Thoraipakkam", "Chennai", "600097", 12.9416, 80.2362),
  a("Tondiarpet", "Chennai", "600081", 13.1278, 80.2889),
  a("Triplicane", "Chennai", "600005", 13.0588, 80.2756),
  a("Vadapalani", "Chennai", "600026", 13.0502, 80.2121),
  a("Valasaravakkam", "Chennai", "600087", 13.0403, 80.1723),
  a("Velachery", "Chennai", "600042", 12.9756, 80.2212),
  a("Villivakkam", "Chennai", "600049", 13.1084, 80.2061),
  a("Virugambakkam", "Chennai", "600092", 13.0532, 80.1882),
  a("Washermanpet", "Chennai", "600021", 13.1149, 80.2837),
  a("West Mambalam", "Chennai", "600033", 13.0383, 80.2209),
  a("Coimbatore", "Coimbatore", "641001", 11.0168, 76.9558, "Coimbatore", ["Kovai"]),
  a("Gandhipuram", "Coimbatore", "641012", 11.0183, 76.9674),
  a("R.S. Puram", "Coimbatore", "641002", 11.0090, 76.9500),
  a("Peelamedu", "Coimbatore", "641004", 11.0300, 77.0200),
  a("Saibaba Colony", "Coimbatore", "641011", 11.0230, 76.9440),
  a("Singanallur", "Coimbatore", "641005", 10.9990, 77.0320),
  a("Saravanampatti", "Coimbatore", "641035", 11.0790, 76.9990),
  a("Race Course", "Coimbatore", "641018", 11.0000, 76.9780),
  a("Ukkadam", "Coimbatore", "641001", 10.9890, 76.9620),
  a("Vadavalli", "Coimbatore", "641041", 11.0250, 76.9050),
  a("Ganapathy", "Coimbatore", "641006", 11.0400, 76.9750),
  a("Kuniyamuthur", "Coimbatore", "641008", 10.9600, 76.9500),
  a("Thudiyalur", "Coimbatore", "641034", 11.0800, 76.9400),
  a("Sulur", "Sulur", "641402", 11.0250, 77.1250, "Coimbatore"),
  a("Pollachi", "Pollachi", "642001", 10.6589, 77.0085, "Coimbatore"),
  a("Mettupalayam", "Mettupalayam", "641301", 11.2990, 76.9350, "Coimbatore"),
  a("Madurai", "Madurai", "625001", 9.9252, 78.1198, "Madurai"),
  a("Anna Nagar", "Madurai", "625020", 9.9200, 78.1450),
  a("K.K. Nagar", "Madurai", "625020", 9.9280, 78.1520),
  a("Tallakulam", "Madurai", "625002", 9.9390, 78.1330),
  a("Mattuthavani", "Madurai", "625007", 9.9450, 78.1590),
  a("Arapalayam", "Madurai", "625016", 9.9330, 78.1030),
  a("Thirupparankundram", "Madurai", "625005", 9.8810, 78.0720),
  a("Thiruppalai", "Madurai", "625014", 9.9700, 78.1400),
  a("Melur", "Melur", "625106", 10.0320, 78.3380, "Madurai"),
  a("Usilampatti", "Usilampatti", "625532", 9.9650, 77.7880, "Madurai"),
  a("Tiruchirappalli", "Tiruchirappalli", "620001", 10.7905, 78.7047, "Tiruchirappalli", ["Trichy", "Tiruchi"]),
  a("Srirangam", "Tiruchirappalli", "620006", 10.8620, 78.6930),
  a("Thillai Nagar", "Tiruchirappalli", "620018", 10.8250, 78.6830),
  a("Cantonment", "Tiruchirappalli", "620001", 10.8000, 78.6850),
  a("K.K. Nagar", "Tiruchirappalli", "620021", 10.7600, 78.7100),
  a("Thiruverumbur", "Tiruchirappalli", "620013", 10.7770, 78.7700),
  a("Woraiyur", "Tiruchirappalli", "620003", 10.8280, 78.6780),
  a("Manapparai", "Manapparai", "621306", 10.6070, 78.4250, "Tiruchirappalli"),
  a("Salem", "Salem", "636001", 11.6643, 78.1460, "Salem"),
  a("Fairlands", "Salem", "636016", 11.6780, 78.1320),
  a("Hasthampatti", "Salem", "636007", 11.6750, 78.1550),
  a("Attur", "Attur", "636102", 11.5960, 78.6000, "Salem"),
  a("Mettur", "Mettur", "636401", 11.7860, 77.8010, "Salem"),
  a("Omalur", "Omalur", "636455", 11.7430, 78.0450, "Salem"),
  a("Yercaud", "Yercaud", "636601", 11.7753, 78.2093, "Salem"),
  a("Tirunelveli", "Tirunelveli", "627001", 8.7139, 77.7567, "Tirunelveli", ["Nellai"]),
  a("Palayamkottai", "Tirunelveli", "627002", 8.7230, 77.7350),
  a("Ambasamudram", "Ambasamudram", "627401", 8.7080, 77.4530, "Tirunelveli"),
  a("Erode", "Erode", "638001", 11.3410, 77.7172, "Erode"),
  a("Perundurai", "Perundurai", "638052", 11.2750, 77.5870, "Erode"),
  a("Gobichettipalayam", "Gobichettipalayam", "638452", 11.4550, 77.4420, "Erode", ["Gobi"]),
  a("Bhavani", "Bhavani", "638301", 11.4450, 77.6820, "Erode"),
  a("Tiruppur", "Tiruppur", "641601", 11.1085, 77.3411, "Tiruppur", ["Tirupur"]),
  a("Avinashi", "Avinashi", "641654", 11.1930, 77.2680, "Tiruppur"),
  a("Palladam", "Palladam", "641664", 10.9900, 77.2860, "Tiruppur"),
  a("Udumalaipettai", "Udumalaipettai", "642126", 10.5850, 77.2470, "Tiruppur", ["Udumalpet"]),
  a("Dharapuram", "Dharapuram", "638656", 10.7380, 77.5320, "Tiruppur"),
  a("Vellore", "Vellore", "632001", 12.9165, 79.1325, "Vellore"),
  a("Katpadi", "Vellore", "632007", 12.9690, 79.1460),
  a("Gudiyatham", "Gudiyatham", "632602", 12.9450, 78.8730, "Vellore"),
  a("Thoothukudi", "Thoothukudi", "628001", 8.7642, 78.1348, "Thoothukudi", ["Tuticorin"]),
  a("Tiruchendur", "Tiruchendur", "628215", 8.4970, 78.1190, "Thoothukudi"),
  a("Kovilpatti", "Kovilpatti", "628501", 9.1710, 77.8700, "Thoothukudi"),
  a("Thanjavur", "Thanjavur", "613001", 10.7870, 79.1378, "Thanjavur", ["Tanjore"]),
  a("Kumbakonam", "Kumbakonam", "612001", 10.9617, 79.3881, "Thanjavur"),
  a("Pattukkottai", "Pattukkottai", "614601", 10.4230, 79.3190, "Thanjavur"),
  a("Dindigul", "Dindigul", "624001", 10.3673, 77.9803, "Dindigul"),
  a("Palani", "Palani", "624601", 10.4500, 77.5200, "Dindigul"),
  a("Kodaikanal", "Kodaikanal", "624101", 10.2381, 77.4892, "Dindigul", ["Kodai"]),
  a("Nagercoil", "Nagercoil", "629001", 8.1833, 77.4119, "Kanniyakumari"),
  a("Kanyakumari", "Kanyakumari", "629702", 8.0883, 77.5385, "Kanniyakumari", ["Kanniyakumari"]),
  a("Marthandam", "Marthandam", "629165", 8.3070, 77.2210, "Kanniyakumari"),
  a("Kancheepuram", "Kancheepuram", "631501", 12.8342, 79.7036, "Kancheepuram", ["Kanchipuram"]),
  a("Sriperumbudur", "Sriperumbudur", "602105", 12.9670, 79.9410, "Kancheepuram"),
  a("Chengalpattu", "Chengalpattu", "603001", 12.6819, 79.9888, "Chengalpattu"),
  a("Mahabalipuram", "Mahabalipuram", "603104", 12.6208, 80.1945, "Chengalpattu", ["Mamallapuram"]),
  a("Tiruvallur", "Tiruvallur", "602001", 13.1430, 79.9087, "Tiruvallur", ["Thiruvallur"]),
  a("Ponneri", "Ponneri", "601204", 13.3380, 80.1940, "Tiruvallur"),
  a("Gummidipoondi", "Gummidipoondi", "601201", 13.4070, 80.1080, "Tiruvallur"),
  a("Tiruttani", "Tiruttani", "631209", 13.1750, 79.6160, "Tiruvallur"),
  a("Cuddalore", "Cuddalore", "607001", 11.7480, 79.7714, "Cuddalore"),
  a("Chidambaram", "Chidambaram", "608001", 11.3990, 79.6930, "Cuddalore"),
  a("Neyveli", "Neyveli", "607801", 11.5430, 79.4760, "Cuddalore"),
  a("Virudhachalam", "Virudhachalam", "606001", 11.5180, 79.3240, "Cuddalore"),
  a("Viluppuram", "Viluppuram", "605602", 11.9401, 79.4861, "Viluppuram", ["Villupuram"]),
  a("Tindivanam", "Tindivanam", "604001", 12.2340, 79.6550, "Viluppuram"),
  a("Kallakurichi", "Kallakurichi", "606202", 11.7380, 78.9590, "Kallakurichi"),
  a("Tiruvannamalai", "Tiruvannamalai", "606601", 12.2253, 79.0747, "Tiruvannamalai"),
  a("Arani", "Arani", "632301", 12.6680, 79.2850, "Tiruvannamalai"),
  a("Vandavasi", "Vandavasi", "604408", 12.5030, 79.6200, "Tiruvannamalai"),
  a("Ranipet", "Ranipet", "632401", 12.9273, 79.3330, "Ranipet"),
  a("Arakkonam", "Arakkonam", "631001", 13.0840, 79.6700, "Ranipet"),
  a("Tirupattur", "Tirupattur", "635601", 12.4960, 78.5670, "Tirupattur"),
  a("Vaniyambadi", "Vaniyambadi", "635751", 12.6820, 78.6200, "Tirupattur"),
  a("Ambur", "Ambur", "635802", 12.7910, 78.7160, "Tirupattur"),
  a("Krishnagiri", "Krishnagiri", "635001", 12.5186, 78.2137, "Krishnagiri"),
  a("Hosur", "Hosur", "635109", 12.7409, 77.8253, "Krishnagiri"),
  a("Dharmapuri", "Dharmapuri", "636701", 12.1211, 78.1582, "Dharmapuri"),
  a("Namakkal", "Namakkal", "637001", 11.2189, 78.1674, "Namakkal"),
  a("Tiruchengode", "Tiruchengode", "637211", 11.3800, 77.8950, "Namakkal"),
  a("Rasipuram", "Rasipuram", "637408", 11.4600, 78.1800, "Namakkal"),
  a("Karur", "Karur", "639001", 10.9601, 78.0766, "Karur"),
  a("Ooty", "Ooty", "643001", 11.4102, 76.6950, "Nilgiris", ["Udhagamandalam", "Ootacamund"]),
  a("Coonoor", "Coonoor", "643101", 11.3530, 76.7959, "Nilgiris"),
  a("Kotagiri", "Kotagiri", "643217", 11.4210, 76.8610, "Nilgiris"),
  a("Perambalur", "Perambalur", "621212", 11.2342, 78.8807, "Perambalur"),
  a("Ariyalur", "Ariyalur", "621704", 11.1401, 79.0786, "Ariyalur"),
  a("Pudukkottai", "Pudukkottai", "622001", 10.3797, 78.8205, "Pudukkottai"),
  a("Aranthangi", "Aranthangi", "614616", 10.1720, 78.9910, "Pudukkottai"),
  a("Sivaganga", "Sivaganga", "630561", 9.8433, 78.4809, "Sivaganga"),
  a("Karaikudi", "Karaikudi", "630001", 10.0730, 78.7800, "Sivaganga"),
  a("Ramanathapuram", "Ramanathapuram", "623501", 9.3639, 78.8395, "Ramanathapuram", ["Ramnad"]),
  a("Rameswaram", "Rameswaram", "623526", 9.2876, 79.3129, "Ramanathapuram"),
  a("Paramakudi", "Paramakudi", "623707", 9.5440, 78.5910, "Ramanathapuram"),
  a("Virudhunagar", "Virudhunagar", "626001", 9.5680, 77.9624, "Virudhunagar"),
  a("Sivakasi", "Sivakasi", "626123", 9.4533, 77.7979, "Virudhunagar"),
  a("Rajapalayam", "Rajapalayam", "626117", 9.4510, 77.5540, "Virudhunagar"),
  a("Srivilliputhur", "Srivilliputhur", "626125", 9.5090, 77.6330, "Virudhunagar"),
  a("Aruppukottai", "Aruppukottai", "626101", 9.5130, 78.0990, "Virudhunagar"),
  a("Tenkasi", "Tenkasi", "627811", 8.9590, 77.3150, "Tenkasi"),
  a("Sankarankovil", "Sankarankovil", "627756", 9.1720, 77.5440, "Tenkasi"),
  a("Theni", "Theni", "625531", 10.0104, 77.4768, "Theni"),
  a("Bodinayakanur", "Bodinayakanur", "625513", 10.0110, 77.3500, "Theni", ["Bodi"]),
  a("Cumbum", "Cumbum", "625516", 9.7370, 77.2830, "Theni"),
  a("Thiruvarur", "Thiruvarur", "610001", 10.7726, 79.6368, "Thiruvarur", ["Tiruvarur"]),
  a("Mannargudi", "Mannargudi", "614001", 10.6650, 79.4500, "Thiruvarur"),
  a("Nagapattinam", "Nagapattinam", "611001", 10.7672, 79.8449, "Nagapattinam"),
  a("Velankanni", "Velankanni", "611111", 10.6810, 79.8500, "Nagapattinam"),
  a("Mayiladuthurai", "Mayiladuthurai", "609001", 11.1018, 79.6520, "Mayiladuthurai"),
];

const squash = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, "");
const names = (x: Area) => [x.name, ...(x.aka ?? [])].map(squash);

/**
 * Areas for what the owner typed: a PIN code (or its start), part of an area's name, or a city.
 * Area names that start with the text come first, then areas in a city that starts with it,
 * then names that contain it. "coimbatore" lists Coimbatore and its areas.
 */
export function suggestAreas(query: string, limit = 6): Area[] {
  const q = squash(query);
  if (!q) return [];
  if (/^\d+$/.test(q)) return TAMIL_NADU_AREAS.filter((x) => x.pin.startsWith(q)).slice(0, limit);
  const starts = TAMIL_NADU_AREAS.filter((x) => names(x).some((n) => n.startsWith(q)));
  const inCity = TAMIL_NADU_AREAS.filter(
    (x) => !starts.includes(x) && [x.city, x.district ?? ""].some((c) => squash(c).startsWith(q)),
  );
  const contains = TAMIL_NADU_AREAS.filter(
    (x) => !starts.includes(x) && !inCity.includes(x) && names(x).some((n) => n.includes(q)),
  );
  return [...starts, ...inCity, ...contains].slice(0, limit);
}

/** The line under the name: "Coimbatore, Tamil Nadu", or "Coimbatore district, Tamil Nadu" for a town. */
export function areaPlace(x: Pick<Area, "name" | "city" | "district">) {
  if (x.city !== x.name) return `${x.city}, ${STATE}`;
  return x.district && x.district !== x.name ? `${x.district} district, ${STATE}` : STATE;
}

/** "Velachery, Chennai, Tamil Nadu" or "Pollachi, Coimbatore district, Tamil Nadu" */
export const areaLabel = (x: Area) => `${x.name}, ${areaPlace(x)}`;
