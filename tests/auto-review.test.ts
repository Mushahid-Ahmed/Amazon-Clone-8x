import assert from "node:assert/strict";
import { test } from "node:test";
import { evaluateListingReview } from "../lib/review/auto-review";

const CONTACT_MESSAGE = "Automatic review rejected this listing: remove phone numbers, email addresses, links or full IMEI numbers from the listing text. Buyers contact you through TechDrop messages.";

test("a clean electronics listing is approved without human review", () => {
  assert.deepEqual(
    evaluateListingReview({
      title: "Samsung Galaxy S23 Ultra 256GB",
      seller_notes: "PTA approved, original box and charger included. Minor scratch on the frame.",
      area: "DHA Phase 5",
    }),
    { decision: "approve" },
  );
});

test("a phone number in the notes is refused as contact details", () => {
  assert.deepEqual(
    evaluateListingReview({
      title: "iPhone 13 128GB",
      seller_notes: "WhatsApp 0300 1234567 for a quick deal.",
      area: "Gulberg",
    }),
    { decision: "reject", message: CONTACT_MESSAGE },
  );
});

test("an email address, a link and a full IMEI are each refused", () => {
  for (const seller_notes of [
    "Contact me at seller@example.com",
    "Photos at https://example.com/gallery",
    "IMEI 356789012345678 on the box",
  ]) {
    assert.deepEqual(
      evaluateListingReview({ title: "Pixel 7", seller_notes, area: "Model Town" }),
      { decision: "reject", message: CONTACT_MESSAGE },
    );
  }
});

test("prohibited goods are refused with the rule that matched", () => {
  assert.deepEqual(
    evaluateListingReview({ title: "Selling a stolen iPhone", seller_notes: "No questions asked.", area: "Saddar" }),
    {
      decision: "reject",
      message: "Automatic review rejected this listing: stolen or hacked goods are not allowed on TechDrop. Remove them and try again.",
    },
  );
  assert.deepEqual(
    evaluateListingReview({ title: "Original replica Apple Watch", seller_notes: "Looks exactly like the real one.", area: "Saddar" }),
    {
      decision: "reject",
      message: "Automatic review rejected this listing: counterfeit goods are not allowed on TechDrop. Remove them and try again.",
    },
  );
});

test("model names and prices are not mistaken for contact details", () => {
  assert.deepEqual(
    evaluateListingReview({
      title: "Infinix Hot 30 8GB 128GB",
      seller_notes: "Fixed price 24500, no swaps. Battery health is good.",
      area: "Johar Town",
    }),
    { decision: "approve" },
  );
});
