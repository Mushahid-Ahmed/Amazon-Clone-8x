import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { headers } from "next/headers";
import { notFound } from "next/navigation";
import { formatListingAge, formatPkr, getListingImageUrl } from "../../../lib/marketplace";
import { getActiveListing, getListingContactState, getOtherActiveListings } from "../../../lib/marketplace-server";
import ContactSellerButton from "../../../components/marketplace/ContactSellerButton";
import ListingCard from "../../../components/marketplace/ListingCard";
import ListingShareLinks from "../../../components/marketplace/ListingShareLinks";
import ReportListingButton from "../../../components/marketplace/ReportListingButton";

type Props = { params: Promise<{ id: string }> };

const CONDITION_URLS: Record<string, string> = {
  New: "https://schema.org/NewCondition",
  "Like new": "https://schema.org/UsedCondition",
  Good: "https://schema.org/UsedCondition",
  Fair: "https://schema.org/UsedCondition",
  "For parts": "https://schema.org/DamagedCondition",
};

function listingUrl(id: string): string {
  const base = process.env.NEXT_PUBLIC_SITE_URL;
  return base ? new URL(`/listing/${id}`, base).toString() : `/listing/${id}`;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  const listing = await getActiveListing(id);
  if (!listing) return { title: "Listing not found" };
  const description = `${listing.condition} ${listing.brand} ${listing.model} listed in ${listing.city}, Pakistan.`;
  const image = getListingImageUrl(listing.images[0]);
  const url = listingUrl(id);
  return {
    title: listing.title,
    description,
    alternates: { canonical: url },
    openGraph: {
      title: listing.title,
      description,
      url,
      type: "website",
      images: [{ url: image, alt: `${listing.title} on TechDrop` }],
    },
    twitter: {
      card: "summary_large_image",
      title: listing.title,
      description,
      images: [image],
    },
  };
}

export default async function ListingPage({ params }: Props) {
  const { id } = await params;
  const listing = await getActiveListing(id);
  if (!listing) notFound();
  const [moreFromSeller, contactState] = await Promise.all([
    getOtherActiveListings(listing.seller_id, id),
    getListingContactState(id, listing.seller_id),
  ]);

  const shareUrl = listingUrl(id);
  const shareText = `${listing.title} · ${formatPkr(listing.price_pkr)} · ${listing.city} · ${shareUrl}`;
  const nonce = (await headers()).get("x-nonce") ?? undefined;
  const productJsonLd = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: listing.title,
    image: listing.images.map(getListingImageUrl),
    description: `${listing.condition} ${listing.brand} ${listing.model} listed in ${listing.area}, ${listing.city}.`,
    brand: { "@type": "Brand", name: listing.brand },
    offers: {
      "@type": "Offer",
      url: shareUrl,
      priceCurrency: "PKR",
      price: listing.price_pkr,
      availability: "https://schema.org/InStock",
      itemCondition: CONDITION_URLS[listing.condition] ?? "https://schema.org/UsedCondition",
    },
    datePosted: listing.created_at,
  };

  return (
    <article className="mx-auto max-w-6xl px-6 py-10">
      <script
        type="application/ld+json"
        nonce={nonce}
        dangerouslySetInnerHTML={{ __html: JSON.stringify(productJsonLd).replace(/</g, "\\u003c") }}
      />
      <Link href="/search" className="text-sm font-medium text-accent-secondary hover:underline">← Browse listings</Link>
      <div className="mt-6 grid gap-10 lg:grid-cols-2">
        <div className="grid gap-3 sm:grid-cols-2">
          {listing.images.map((path, index) => (
            <div key={path} className="relative aspect-square overflow-hidden rounded-2xl bg-surface">
              <Image src={getListingImageUrl(path)} alt={`${listing.title}, photo ${index + 1}`} fill className="object-cover" />
            </div>
          ))}
        </div>
        <div>
          <p className="text-sm font-semibold text-accent-secondary">{listing.category} · {listing.subcategory}</p>
          <h1 className="mt-2 text-3xl font-bold tracking-tight text-text-primary">{listing.title}</h1>
          <p className="mt-4 text-2xl font-bold text-text-primary">{formatPkr(listing.price_pkr)}</p>
          <dl className="mt-8 divide-y divide-border rounded-2xl border border-border">
            <Detail label="Condition" value={listing.condition} />
            <Detail label="Location" value={`${listing.area}, ${listing.city}`} />
            <Detail label="Listed" value={formatListingAge(listing.created_at)} />
            {listing.variant && <Detail label="Variant" value={listing.variant} />}
            {listing.category === "Phones" && <Detail label="PTA status" value={listing.pta_status} />}
          </dl>
          <p className="mt-6 text-sm text-text-secondary">
            This listing was submitted by a seller on TechDrop. Verify the device and agree on a safe local transaction before payment.
          </p>
          {contactState.kind === "seller" ? (
            <div className="mt-6 rounded-2xl border border-border bg-surface p-5">
              <h2 className="text-lg font-semibold text-text-primary">This is your listing</h2>
              <p className="mt-1 text-sm text-text-secondary">
                Buyers see a message button here. Update the price, photos or status from your seller tools.
              </p>
              <Link href={`/sell/${listing.id}`} className="mt-4 inline-flex rounded-full bg-accent px-6 py-3 font-semibold text-white">
                Edit listing
              </Link>
            </div>
          ) : contactState.kind === "returning-buyer" ? (
            <div className="mt-6">
              <Link href={`/messages/${contactState.conversationId}`} className="block w-full rounded-full bg-accent px-6 py-3 text-center font-semibold text-white">
                Continue conversation
              </Link>
              <p className="mt-2 text-xs text-text-secondary">
                You already have a conversation with this seller about this listing.
              </p>
            </div>
          ) : (
            <ContactSellerButton listingId={listing.id} />
          )}
          <ListingShareLinks url={shareUrl} text={shareText} />
          <div className="mt-6 border-t border-border pt-5">
            <ReportListingButton listingId={listing.id} />
          </div>
        </div>
      </div>
      {moreFromSeller.length > 0 && (
        <section aria-labelledby="more-from-seller-heading" className="mt-12 border-t border-border pt-8">
          <h2 id="more-from-seller-heading" className="text-xl font-bold tracking-tight text-text-primary">
            More from this seller
          </h2>
          <div className="mt-5 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {moreFromSeller.map((item) => (
              <ListingCard key={item.id} listing={item} />
            ))}
          </div>
        </section>
      )}
    </article>
  );
}

function Detail({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between gap-4 px-4 py-3 text-sm">
      <dt className="text-text-secondary">{label}</dt>
      <dd className="text-right font-medium text-text-primary">{value}</dd>
    </div>
  );
}
