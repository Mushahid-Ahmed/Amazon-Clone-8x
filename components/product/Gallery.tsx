"use client";

import Image from "next/image";
import { useState } from "react";
import type { Product } from "../../types";

export default function Gallery({ product }: { product: Product }) {
  const [selected, setSelected] = useState(0);

  return (
    <div>
      <div className="relative aspect-square overflow-hidden rounded-2xl border border-border bg-surface p-8">
        <Image
          src={product.images[selected]}
          alt={product.title}
          fill
          priority
          sizes="(max-width: 1024px) 90vw, 520px"
          className="object-contain"
        />
      </div>
      <div className="mt-4 grid grid-cols-4 gap-3">
        {product.images.map((image, index) => (
          <button
            key={image}
            type="button"
            onClick={() => setSelected(index)}
            aria-label={`View image ${index + 1} of ${product.images.length} for ${product.title}`}
            aria-current={selected === index ? "true" : undefined}
            className={`relative aspect-square overflow-hidden rounded-xl border-2 bg-surface transition ${
              selected === index ? "border-accent" : "border-border hover:border-text-muted"
            }`}
          >
            <Image src={image} alt="" fill sizes="110px" className="object-cover" />
          </button>
        ))}
      </div>
    </div>
  );
}
