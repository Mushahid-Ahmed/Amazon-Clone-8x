import Image from "next/image";
import Link from "next/link";
import type { ListingSummary } from "../../lib/marketplace";
import { formatListingAge, formatPkr, getListingImageUrl } from "../../lib/marketplace";

export default function ListingCard({ listing }: { listing: ListingSummary }) {
  const image = listing.images[0] ? getListingImageUrl(listing.images[0]) : "";
  return (
    <article className="overflow-hidden rounded-2xl border border-border bg-background">
      <Link href={`/listing/${listing.id}`} className="block">
        <div className="relative aspect-[4/3] bg-surface">
          {image ? (
            <Image src={image} alt={`${listing.title} listing photo`} fill className="object-cover" />
          ) : (
            <div className="flex h-full items-center justify-center text-sm text-text-muted">No photo</div>
          )}
        </div>
        <div className="space-y-2 p-4">
          <p className="text-lg font-bold text-text-primary">{formatPkr(listing.price_pkr)}</p>
          <h2 className="line-clamp-2 font-semibold text-text-primary">{listing.title}</h2>
          <p className="text-sm text-text-secondary">
            {listing.condition} · {listing.city}{listing.area ? `, ${listing.area}` : ""}
          </p>
          <p className="text-xs text-text-muted">Listed {formatListingAge(listing.created_at)}</p>
        </div>
      </Link>
    </article>
  );
}
