import { z } from "zod";

const cardSchema = z.strictObject({
  variant: z.string().max(64),
  image: z.string().max(500000).regex(/^data:image\/jpeg;base64,[A-Za-z0-9+/]+=*$/),
});

export const mixSchema = z.strictObject({
  code: z.string().max(64),
  cards: z.array(cardSchema).max(8),
  grams: z.string().max(16),
  revision: z.string().max(120),
  recipe: z.string().max(50000),
  generatedVariant: z.string().max(64).optional(),
});

export type Mix = z.infer<typeof mixSchema>;
export const emptyMix: Mix = { code: "", cards: [], grams: "100", revision: "", recipe: "" };

export function normalize(value: string) {
  return value.trim().toUpperCase();
}

export function calculate(mix: Mix, variant: string) {
  if (!mix.recipe.trim() || !mix.revision.trim()) {
    throw new Error("Formula unavailable. Add the supplier revision and individual toner weights for this paint code and variant.");
  }
  const target = Math.round(Number(mix.grams) * 100);
  if (!/^\d{1,6}(\.\d{1,2})?$/.test(mix.grams) || target <= 0) {
    throw new Error("Enter a positive batch weight with up to two decimal places.");
  }
  const parts = new Map<string, bigint>();
  for (const line of mix.recipe.trim().split(/\r?\n/)) {
    if (!line.trim()) continue;
    const fields = line.split(/[,\t|]/).map(normalize);
    const [code, card, toner, weight] = fields;
    if (fields.length !== 4 || !code || !card || !toner || !weight ||
        !/^\d{1,8}(\.\d{1,6})?$/.test(weight) || Number(weight) <= 0) {
      throw new Error("Each row needs paint code, variant, toner code and a positive weight in grams. Omit headers.");
    }
    if (code !== normalize(mix.code) || card !== normalize(variant)) continue;
    if (parts.has(toner)) throw new Error("Duplicate toner code " + toner + ". Check the supplier weights.");
    const [whole, fraction = ""] = weight.split(".");
    parts.set(toner, BigInt(whole + fraction.padEnd(6, "0")));
  }
  if (!parts.size) throw new Error("Formula unavailable. No supplier rows match " + mix.code + " / " + variant + ".");
  const total = [...parts.values()].reduce((sum, part) => sum + part, 0n);
  let cumulative = 0n;
  let last = 0;
  return [...parts].map(([toner, part]) => {
    cumulative += part;
    // Round the running scale target once, so the final reading equals the batch weight.
    const scale = Number((BigInt(target) * cumulative + total / 2n) / total);
    const add = scale - last;
    if (add <= 0) throw new Error("A toner rounds to zero at 0.01 g precision. Increase the batch weight.");
    last = scale;
    return { toner, add: (add / 100).toFixed(2), scale: (scale / 100).toFixed(2) };
  });
}

async function draw(source: File | string, size: number) {
  const image = new Image();
  image.src = typeof source === "string" ? source : URL.createObjectURL(source);
  try {
    await image.decode();
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = size;
    const context = canvas.getContext("2d")!;
    const side = Math.min(image.naturalWidth, image.naturalHeight);
    context.drawImage(image, (image.naturalWidth - side) / 2, (image.naturalHeight - side) / 2,
      side, side, 0, 0, size, size);
    return context;
  } catch {
    throw new Error("A photograph could not be decoded. Choose a readable JPEG, PNG or WebP file.");
  } finally {
    if (typeof source !== "string") URL.revokeObjectURL(image.src);
  }
}

export async function cardImage(file: File) {
  return (await draw(file, 400)).canvas.toDataURL("image/jpeg", 0.9);
}

async function sample(source: File | string) {
  const context = await draw(source, 80);
  const pixels = context.getImageData(30, 30, 20, 20).data;
  const channels = [0, 1, 2].map((channel) => {
    const values: number[] = [];
    for (let i = 0; i < pixels.length; i += 4) {
      if (pixels[i + 3] === 255) values.push(pixels[i + channel]!);
    }
    if (!values.length) throw new Error("Centre the painted area in every image.");
    return values.sort((a, b) => a - b)[Math.floor(values.length / 2)]!;
  });
  return channels;
}

export async function closestCard(files: File[], cards: Mix["cards"]) {
  const samples = [];
  for (const file of files) samples.push(await sample(file));
  const scores = [];
  for (const card of cards) {
    const colour = await sample(card.image);
    const score = samples.reduce((sum, panel) =>
      sum + Math.hypot(...panel.map((value, i) => value - colour[i]!)), 0);
    scores.push({ variant: card.variant.trim(), score });
  }
  scores.sort((a, b) => a.score - b.score);
  if (scores[1] && scores[0]!.score === scores[1].score) {
    throw new Error("Two cards match equally. Retake the photos or keep only the confirmed variant.");
  }
  return scores[0]!.variant;
}
