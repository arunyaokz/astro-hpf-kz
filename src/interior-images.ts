function interiorImage(name: string, width: number, height: number, smallWidth: number, sizes: string) {
  const base = `/images/corporate/interior-${name}-20261201`;
  return {
    src: `${base}.webp`,
    srcset: `${base}-small.webp ${smallWidth}w, ${base}.webp ${width}w`,
    width,
    height,
    sizes,
    decoding: "async" as const,
  };
}

const portraitSizes = "(max-width: 52rem) 92vw, 42vw";

export const interiorImages = {
  services: interiorImage("services", 1120, 1400, 640, portraitSizes),
  routes: interiorImage("routes", 1120, 1400, 640, portraitSizes),
  about: interiorImage("about", 1120, 1400, 640, portraitSizes),
  contact: interiorImage("contact", 1120, 1400, 640, "(max-width: 52rem) 92vw, 36vw"),
  products: interiorImage("products", 1664, 936, 832, "100vw"),
};

export const productImageCaption = {
  zh: "AI 概念图 · 非 HPF 自有车辆",
  en: "AI concept image · not an HPF-owned vehicle",
  ru: "Иллюстрация ИИ · автомобиль не принадлежит HPF",
};
