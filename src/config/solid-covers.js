// Names and hexadecimal colours follow Colour Press's solid colour palette.
// Each family stays in the printed order so customers browse ten shades at a time.
export const SOLID_COVER_GROUPS = [
  { name: "Deep tones", colours: [
    ["Black", "#000000"], ["Charcoal", "#2F2F2F"], ["Espresso", "#342F2C"], ["Midnight", "#253451"], ["Navy", "#0B2247"],
    ["Indigo", "#1F2A5A"], ["Deep Plum", "#2E1A47"], ["Aubergine", "#3D0C3F"], ["Blackcurrant", "#392C55"], ["Forest", "#164B3B"],
  ] },
  { name: "Rich colours", colours: [
    ["Burgundy", "#800020"], ["Maroon", "#780807"], ["Chocolate", "#3E2723"], ["Mulberry", "#6E2C91"], ["Grape", "#693277"],
    ["Royal Purple", "#480082"], ["Cobalt", "#1E40AF"], ["Electric Blue", "#007BFF"], ["Emerald", "#0E7C5B"], ["Hunter", "#0D3D2E"],
  ] },
  { name: "Blues & teals", colours: [
    ["Deep Tide", "#123D4A"], ["Storm", "#304558"], ["Denim", "#3B4E6B"], ["Blue Slate", "#4D6588"], ["Navy Blue", "#2B4C7E"],
    ["Marina Mist", "#659BB5"], ["Lagoon", "#287D91"], ["Aqua", "#1689A4"], ["Teal", "#4CAEB2"], ["Sea Glass", "#7FC1C9"],
  ] },
  { name: "Greens", colours: [
    ["Olive", "#496652"], ["Pine", "#0F5132"], ["Moss", "#6B8E6A"], ["Sage Green", "#B7C4A7"], ["Eucalyptus", "#A7B8A2"],
    ["Laurel", "#82966C"], ["Avocado", "#9CAF88"], ["Pistachio", "#C6D6A4"], ["Matcha", "#8FB37C"], ["Lime", "#C7D89A"],
  ] },
  { name: "Yellows & oranges", colours: [
    ["Mustard", "#D1A02F"], ["Honey", "#F6B93B"], ["Sand Yellow", "#F3D27A"], ["Sunshine", "#FDB52D"], ["Marigold", "#F59E0B"],
    ["Tangerine", "#F28A27"], ["Burnt Orange", "#D35400"], ["Pumpkin", "#E25B22"], ["Apricot", "#FFA07A"], ["Peach Bloom", "#F2A1A7"],
  ] },
  { name: "Reds & corals", colours: [
    ["Scarlet", "#FF3027"], ["Cherry", "#A81D2D"], ["Crimson", "#BD1828"], ["Poppy", "#C65D42"], ["Brick", "#B95740"],
    ["Terracotta", "#9B4F37"], ["Rust", "#9B4F37"], ["Coral", "#DA7772"], ["Soft Hibiscus", "#BB595B"], ["Raspberry", "#B8376B"],
  ] },
  { name: "Pinks", colours: [
    ["Magenta", "#C2188C"], ["Fuchsia", "#B73C78"], ["Flamingo", "#E45F82"], ["Melon", "#FFB3A7"], ["Blush Rose", "#E1C3C0"],
    ["Rosewood", "#C77D86"], ["Rose Quartz", "#F5CBCD"], ["Candyfloss", "#E8A4AB"], ["Powder", "#F5D2CB"], ["Pearl", "#FCE6DC"],
  ] },
  { name: "Purples & mauves", colours: [
    ["Deep Mauve", "#4B3E6B"], ["Plum", "#8E5EA2"], ["Orchid", "#B57EDC"], ["Lavender", "#7F6BB3"], ["Wisteria", "#C9B4D9"],
    ["Lilac", "#B39DDB"], ["Purple Haze", "#9A8BCF"], ["Pale Orchid", "#E6D8F0"], ["Mauve", "#B48EA7"], ["Fairy Dust", "#EBD9DC"],
  ] },
  { name: "Browns", colours: [
    ["Coffee Bean", "#3A2F29"], ["Mocha", "#7B5E57"], ["Latte", "#896257"], ["Caramel", "#B2744C"], ["Cocoa Bark", "#8C7356"],
    ["Cinnamon", "#A0522D"], ["Walnut", "#5E4636"], ["Clay", "#C97D60"], ["Toasted Almond", "#C5A078"], ["Nutmeg", "#A88A72"],
  ] },
  { name: "Neutrals", colours: [
    ["Stone", "#8B8680"], ["Greige", "#6D4862"], ["Taupe", "#82746A"], ["Mushroom", "#A69F95"], ["Pebble", "#C8C3B9"],
    ["Warm Grey", "#9E948A"], ["Cool Grey", "#8A8F94"], ["Slate Blue", "#6B7EA1"], ["Steel Grey", "#708099"], ["Sandy Taupe", "#A89F8E"],
  ] },
  { name: "Lights & pastels", colours: [
    ["Sky", "#8AADC8"], ["Frost", "#B3D2DB"], ["Dusty Teal", "#5F8F8F"], ["Mint", "#A9D4C9"], ["Sage", "#BFC39A"],
    ["Ivory", "#F7F3EA"], ["Sand", "#E6D9C7"], ["Glacier", "#D8D8D0"], ["Mist", "#E7E4DC"], ["Pure White", "#FFFFFF"],
  ] },
];

export const SOLID_COVERS = SOLID_COVER_GROUPS.flatMap(({ name: group, colours }) =>
  colours.map(([name, hex]) => ({ name, hex, group })));

// Printed lettering keeps its existing, smaller brand-colour selection.
export const PRINTED_LETTERING_COLOURS = [
  { name: "Navy", hex: "#000080" }, { name: "Teal", hex: "#17b7ab" },
  { name: "Lime", hex: "#bbd53c" }, { name: "Purple", hex: "#a150d1" },
  { name: "Pink", hex: "#e71880" },
];

// Older baskets may still contain a solid cover chosen from the former palette.
const LEGACY_SOLID_COVERS = PRINTED_LETTERING_COLOURS.filter(({ name }) => !SOLID_COVERS.some(colour => colour.name === name));
export const findSolidCover = (name) => SOLID_COVERS.find(colour => colour.name === name) || LEGACY_SOLID_COVERS.find(colour => colour.name === name);

export const DEFAULT_SOLID_COVER = "Navy";
export const SOLID_COVER_ID = "solid-colour";
