import test from "node:test";
import assert from "node:assert/strict";
import { instagramHandle, instagramProfileUrl } from "../src/lib/instagramProfile.ts";

test("Instagram accepts a username and always builds a fixed-origin URL", () => {
  assert.equal(instagramHandle(" @golf.me_nyc "), "golf.me_nyc");
  assert.equal(instagramProfileUrl("@golf.me_nyc"), "https://www.instagram.com/golf.me_nyc/");
  assert.equal(instagramHandle("a".repeat(30)), "a".repeat(30));
});

test("rejects URLs, routing escapes, consecutive dots and malformed usernames", () => {
  for (const unsafe of ["", "@", "a".repeat(31), "https://evil.example", "http://instagram.com/a", "instagram.com/a",
    "@@a", "é", "a b", "a?b", "a#b", "a%2fb", ".a", "a.", "a..b", "//evil.example", "a\\b"]) {
    assert.equal(instagramHandle(unsafe), null, unsafe);
    assert.equal(instagramProfileUrl(unsafe), null, unsafe);
  }
});
