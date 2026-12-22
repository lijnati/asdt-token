/**
 * The first nine tokens created through ASDTTokenFactory, read from its TokenCreated events on Sepolia.
 * A fixed snapshot (it stays true as more are made). Images: public/landing/<symbol>.webp, in the colors strike-token.ts gives their addresses.
 */
export const FIRST_TOKENS = [
  { symbol: "YNWA", name: "You Never Walk Alone", supply: "1,000,000", made: "20 Dec 2026", address: "0x369819068b9869de6ff63b8f6fd34e60844f99f1" },
  { symbol: "RCT", name: "Rotract Club Token", supply: "1,000,000,000", made: "21 Dec 2026", address: "0xbefba687a9288fe615f325a007725fca643f4ad6" },
  { symbol: "CSEC", name: "Csec Token", supply: "1,000,000,000", made: "21 Dec 2026", address: "0x509b35b585d44c8bd1393b3f826e6d2f27a7c98b" },
  { symbol: "BASH", name: "baash token", supply: "10,000", made: "21 Dec 2026", address: "0xd67ab52a619c37d862ee6171d588952299450fc9" },
  { symbol: "LC", name: "Lucy", supply: "10,000", made: "21 Dec 2026", address: "0x4cb226b5792b1d958b229ebdb602846d542a0902" },
  { symbol: "MELAAC", name: "Melaa Token", supply: "100,000", made: "21 Dec 2026", address: "0x89a60159f378951d26a5cd9c8e5a4f6af6345d9e" },
  { symbol: "JEST", name: "John's JEST Tocken", supply: "10,000,000", made: "21 Dec 2026", address: "0x20dd81b14d31bd63982b85a1205c38fde76fac3a" },
  { symbol: "WAWI", name: "wawi token", supply: "10,000,000", made: "21 Dec 2026", address: "0x85ed1a13da16e3039bdc9d453922d006832d3820" },
  { symbol: "MELT", name: "melkamu coin", supply: "4", made: "21 Dec 2026", address: "0x4639843b10ea078285c7a46b0b9dd37ae40cb535" },
] as const;

export type FirstToken = (typeof FIRST_TOKENS)[number];
