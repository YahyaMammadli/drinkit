const unsplash = (id: string, width: number) => `https://images.unsplash.com/photo-${id}?auto=format&fit=crop&w=${width}&q=80`;

export const PHOTOS = {
  hero: unsplash("1541167760496-1628856ab772", 2400),
  barista: unsplash("1507914372368-b2b085b925a1", 1400),
  beans: unsplash("1553292218-4892c2e7e1ae", 1200),
  room: unsplash("1769114474398-a7aef0625ef0", 2400),
  food: unsplash("1763647872237-c76e660cf38b", 1400),
  gallery: [
    unsplash("1502462041640-b3d7e50d0662", 1400),
    unsplash("1616388761741-a5936c6f61f6", 1200),
    unsplash("1758221052634-33f352d1318b", 1200),
    unsplash("1623334044303-241021148842", 1400),
    unsplash("1497636577773-f1231844b336", 1200),
    unsplash("1559496417-e7f25cb247f3", 1200),
  ],
  winterHero: unsplash("1769605767803-870d15e0bc19", 2400),
  winterRoom: unsplash("1638397807980-0890fab9f8df", 2400),
  winterCup: unsplash("1576343794349-705591b60482", 1400),
} as const;
