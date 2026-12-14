const WORDS = { a: 1, an: 1, one: 1, two: 2, to: 2, three: 3, four: 4, for: 4, five: 5,
  six: 6, seven: 7, eight: 8, nine: 9, ten: 10, dozen: 12 };

// "two milk and 3 eggs" -> [{product, qty: 2}, {product, qty: 3}]
export function parseSpeech(text, products) {
  return text.toLowerCase().split(/,|\band\b/).flatMap((part) => {
    const words = part.trim().split(/\s+/);
    const product = [...products]
      .sort((a, b) => b.name.length - a.name.length)
      .find((p) => new RegExp(`\\b${p.name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}(s|es)?\\b`).test(part));
    if (!product) return [];
    const num = words.find((w) => /^\d+$/.test(w) || Object.hasOwn(WORDS, w));
    return [{ product, qty: num ? Number(WORDS[num] ?? num) : 1 }];
  });
}
