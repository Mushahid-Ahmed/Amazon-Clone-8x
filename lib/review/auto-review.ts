export type ListingReviewInput = {
  title: string;
  seller_notes: string;
  area: string;
};

export type ListingReviewDecision =
  | { decision: "approve" }
  | { decision: "reject"; message: string };

const PROHIBITED_RULES: { pattern: RegExp; label: string }[] = [
  { pattern: /\b(guns?|pistols?|rifles?|firearms?|ammunitions?|explosives?|grenades?|silencers?)\b/i, label: "Weapons and ammunition" },
  { pattern: /\b(cocaine|heroin|meth|methamphetamine|marijuana|cannabis|opium|hashish|charas)\b/i, label: "Controlled substances" },
  { pattern: /\b(replicas?|counterfeits?|knock[- ]?offs?|first copy|master copy)\b/i, label: "Counterfeit goods" },
  { pattern: /\b(stolen|hacked)\b/i, label: "Stolen or hacked goods" },
  { pattern: /\b(passports?|cnic|national id|credit cards?|debit cards?|cvv|cvc)\b/i, label: "Identity or payment credentials" },
];

// Phone/IMEI shapes are matched specifically so model numbers and SKUs are not
// mistaken for contact details.
const EMAIL_PATTERN = /[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}/i;
const LINK_PATTERN = /(https?:\/\/|www\.)\S+|\b[a-z0-9-]+\.(com|net|org|pk|io|co|shop|store|link)\b/i;
const PHONE_PATTERN = /(?:\+92|0092|0)[\s-]?3\d{2}[\s-]?\d{7}\b|\b3\d{2}[\s-]?\d{7}\b|\+\d{1,3}[\s-]?\d{6,14}\b|0\d{2,3}[\s-]?\d{7,8}\b|\b\d{15}\b/;

export function evaluateListingReview(input: ListingReviewInput): ListingReviewDecision {
  const listingText = `${input.title}\n${input.seller_notes}`;
  for (const { pattern, label } of PROHIBITED_RULES) {
    if (pattern.test(listingText)) {
      return {
        decision: "reject",
        message: `Automatic review rejected this listing: ${label.toLowerCase()} are not allowed on TechDrop. Remove them and try again.`,
      };
    }
  }

  const contactText = `${input.seller_notes}\n${input.area}`;
  if (EMAIL_PATTERN.test(contactText) || LINK_PATTERN.test(contactText) || PHONE_PATTERN.test(contactText)) {
    return {
      decision: "reject",
      message: "Automatic review rejected this listing: remove phone numbers, email addresses, links or full IMEI numbers from the listing text. Buyers contact you through TechDrop messages.",
    };
  }

  return { decision: "approve" };
}
