// Page builder block definitions — shared by the editor and the public API.

export type HeroBlock = { id: string; type: "hero"; heading: string; subheading: string; imageUrl: string; ctaLabel: string; ctaUrl: string };
export type TextBlock = { id: string; type: "text"; html: string };
export type ImageBlock = { id: string; type: "image"; url: string; alt: string; caption: string };
export type ProductBlock = { id: string; type: "product"; name: string; description: string; price: string; imageUrl: string; url: string };
export type CtaBlock = { id: string; type: "cta"; heading: string; text: string; buttonLabel: string; buttonUrl: string };
export type FaqBlock = { id: string; type: "faq"; heading: string; items: { q: string; a: string }[] };

export type Block = HeroBlock | TextBlock | ImageBlock | ProductBlock | CtaBlock | FaqBlock;
export type BlockType = Block["type"];

export const blockMeta: Record<BlockType, { label: string; description: string }> = {
  hero: { label: "Hero", description: "Big headline, subheading, image and button" },
  text: { label: "Text", description: "Rich text section" },
  image: { label: "Image", description: "Full-width image with caption" },
  product: { label: "Product highlight", description: "Feature one product with a link to Shopify" },
  cta: { label: "Call to action", description: "Prompt with a button, e.g. join the waitlist" },
  faq: { label: "FAQ", description: "Questions and answers" },
};

export function newBlock(type: BlockType): Block {
  const id = Math.random().toString(36).slice(2, 10);
  switch (type) {
    case "hero":
      return { id, type, heading: "", subheading: "", imageUrl: "", ctaLabel: "", ctaUrl: "" };
    case "text":
      return { id, type, html: "" };
    case "image":
      return { id, type, url: "", alt: "", caption: "" };
    case "product":
      return { id, type, name: "", description: "", price: "", imageUrl: "", url: "" };
    case "cta":
      return { id, type, heading: "", text: "", buttonLabel: "", buttonUrl: "" };
    case "faq":
      return { id, type, heading: "Frequently asked questions", items: [{ q: "", a: "" }] };
  }
}
