import { expect, it } from "vitest";
import { showsPhoneBar } from "@/lib/phone-bar";

it.each([
  ["/", true],
  ["/pricing", true],
  ["/booking/abc", true],
  ["/book", false],
  ["/admin", false],
  ["/admin/bookings", false],
])("phone bar on %s: %s", (path, shown) => {
  expect(showsPhoneBar(path)).toBe(shown);
});
