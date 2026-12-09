import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { AdSlot } from "./ad-slot";
import { AffiliateLink } from "./affiliate-link";

describe("monetization components", () => {
  it("does not render or load AdSense before explicit consent", () => {
    const { container } = render(<AdSlot consentGranted={false} />);

    expect(container).toBeEmptyDOMElement();
    expect(
      document.querySelector('script[src*="googlesyndication.com"]'),
    ).not.toBeInTheDocument();
  });

  it("marks affiliate links as sponsored and displays a disclosure", () => {
    render(
      <AffiliateLink href="https://partner.example/products/tool">
        View partner offer
      </AffiliateLink>,
    );

    expect(
      screen.getByRole("link", { name: "View partner offer" }),
    ).toHaveAttribute("rel", "sponsored nofollow noreferrer");
    expect(screen.getByText(/affiliate disclosure/i)).toBeInTheDocument();
  });

  it("rejects unsafe affiliate URLs", () => {
    expect(() =>
      render(
        <AffiliateLink href="javascript:alert(1)">Unsafe link</AffiliateLink>,
      ),
    ).toThrow(/HTTPS URL/);
  });
});
