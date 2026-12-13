import { describe, expect, it } from "vitest";
import { crossSiteUrl } from "../siteOrigins";

describe("crossSiteUrl", () => {
  it("sends account pages from the public site to app.fasiti.io", () => {
    expect(crossSiteUrl("app", "/signup", "fasiti.io")).toBe("https://app.fasiti.io/signup");
    expect(crossSiteUrl("app", "/signin", "www.fasiti.io")).toBe("https://app.fasiti.io/signin");
  });

  it("sends public pages from the app to fasiti.io", () => {
    expect(crossSiteUrl("public", "/", "app.fasiti.io")).toBe("https://fasiti.io/");
  });

  it("keeps links relative when the page is on this address", () => {
    expect(crossSiteUrl("app", "/dashboard", "app.fasiti.io")).toBe("/dashboard");
    expect(crossSiteUrl("public", "/", "fasiti.io")).toBe("/");
  });

  it("keeps links relative on localhost and Vercel previews", () => {
    expect(crossSiteUrl("app", "/signup", "localhost")).toBe("/signup");
    expect(crossSiteUrl("public", "/", "cbtprepcenterweb-git-x.vercel.app")).toBe("/");
  });
});
