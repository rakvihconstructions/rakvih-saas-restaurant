"use client";
import { useState } from "react";
import Link from "next/link";
import { ArrowDownRight, ArrowLeft, ArrowRight, ShoppingBag, UserRound, UtensilsCrossed } from "lucide-react";
import type { WebsiteTemplateId, WebsiteConfig } from "@/types/pos";
import "./restaurant.css";

export const designs = [
  {
    id: "street-bistro",
    name: "Street Bistro",
    description: "A punchy split cover, rotating kitchen stamp and bold three-column menu.",
    image: "/themes/bistro.jpg",
  },
  {
    id: "royal-dine",
    name: "The Dining Room",
    description: "Full-width photography, framed serif lettering and a spacious two-column menu.",
    image: "/themes/royal.jpg",
  },
  {
    id: "minimal-cafe",
    name: "Morning Bake",
    description: "An arched photo, botanical accents and a café menu with illustrated rows.",
    image: "/themes/cafe.jpg",
  },
  {
    id: "midnight-lounge",
    name: "After Hours",
    description: "A dark gallery with a sliding photo reel, copper highlights and tall menu tiles.",
    image: "/themes/lounge.jpg",
  },
] as const;
export function designFor(id?: WebsiteTemplateId) {
  return designs.find((d) => d.id === id) ?? designs[0];
}
type Props = {
  template: WebsiteTemplateId;
  name: string;
  city: string;
  config?: Partial<WebsiteConfig>;
  images?: string[];
  account?: string;
  count?: number;
  onAccount?: () => void;
  onCart?: () => void;
  onReserve?: () => void;
  preview?: boolean;
  hideHeader?: boolean;
  menuHref?: string;
  reserveHref?: string;
};
export function RestaurantHero({
  template,
  name,
  city,
  config: c = {},
  images = [],
  count = 0,
  onAccount,
  onCart,
  onReserve,
  account,
  preview,
  hideHeader = false,
  menuHref = "#menu",
  reserveHref,
}: Props) {
  const design = designFor(template);
  const [slide, setSlide] = useState(0);
  const photos = [...new Set([c.desktopBannerUrl || design.image, ...images.filter(Boolean)])].slice(0, 6);
  const index = slide % photos.length;
  const book = c.showReservations !== false;
  const lounge = design.id === "midnight-lounge",
    cafe = design.id === "minimal-cafe",
    royal = design.id === "royal-dine";

  const showEmbeddedHeader = preview || !hideHeader;

  return (
    <div
      className={"rk-stage " + design.id + (showEmbeddedHeader ? "" : " rk-no-head")}
      id={preview ? undefined : "home"}
      inert={preview}
    >
      {showEmbeddedHeader && (
        <header className="rk-head">
          <a href="#home" className="rk-wordmark">
            {c.logoUrl ? <img alt="" src={c.logoUrl} /> : <UtensilsCrossed />}
            <span>{name}</span>
          </a>
          <nav>
            <a href="#home">Home</a>
            <a href="#menu">Menu</a>
            <a href="#about">Our story</a>
            {book && <a href="#reserve">Reservations</a>}
            <a href="#contact">Contact</a>
          </nav>
          <div className="rk-actions">
            <button onClick={onAccount} aria-label="Account">
              <UserRound />
              <span>{account || "Sign in"}</span>
            </button>
            <button onClick={onCart} aria-label={"Cart, " + count + " items"}>
              <ShoppingBag />
              {count}
            </button>
          </div>
        </header>
      )}
      <div className="rk-cover">
        <figure key={index}>
          <picture>
            {index === 0 && c.mobileBannerUrl && (
              <source media="(max-width:640px)" srcSet={c.mobileBannerUrl} />
            )}
            <img
              src={photos[index]}
              alt={name}
              fetchPriority="high"
              onError={(e) => {
                e.currentTarget.srcset = design.image;
                e.currentTarget.src = design.image;
              }}
            />
          </picture>
          {royal && <div className="rk-frame" />}
          {lounge && photos.length > 1 && (
            <div className="rk-reel">
              <button
                aria-label="Previous photo"
                onClick={() => setSlide((index + photos.length - 1) % photos.length)}
              >
                <ArrowLeft />
              </button>
              <span>
                0{index + 1} / 0{photos.length}
              </span>
              <button aria-label="Next photo" onClick={() => setSlide(index + 1)}>
                <ArrowRight />
              </button>
            </div>
          )}
        </figure>
        <div className="rk-intro">
          <div className="rk-kicker">{c.heroBadge || city || "Welcome"}</div>
          <h1>{c.heroHeadline || name}</h1>
          <p>
            {c.heroSubtitle ||
              (cafe
                ? "From the first coffee to the last crumb."
                : lounge
                  ? "Settle in for an evening around our table."
                  : royal
                    ? "A seasonal menu to share with your favourite people."
                    : "Made to order. Straight from our kitchen.")}
          </p>
          <div className="rk-links">
            {preview || menuHref.startsWith("#") ? (
              <a href={menuHref}>
                {royal ? "Discover the menu" : cafe ? "See our menu" : "View our menu"}
                <ArrowDownRight />
              </a>
            ) : (
              <Link href={menuHref}>
                {royal ? "Discover the menu" : cafe ? "See our menu" : "View our menu"}
                <ArrowDownRight />
              </Link>
            )}
            {book &&
              (reserveHref && !preview ? (
                <Link href={reserveHref} className="rk-secondary-link">
                  Book a table
                </Link>
              ) : (
                <button type="button" onClick={onReserve}>
                  Book a table
                </button>
              ))}
          </div>
        </div>
        {design.id === "street-bistro" && (
          <div className="rk-seal">
            <svg aria-hidden="true" viewBox="0 0 120 120">
              <defs>
                <path
                  id={preview ? "previewCircle" : "shopCircle"}
                  d="M 60 60 m -43 0 a 43 43 0 1 1 86 0 a 43 43 0 1 1 -86 0"
                />
              </defs>
              <text>
                <textPath href={preview ? "#previewCircle" : "#shopCircle"} textLength="268">
                  FRESH FROM THE KITCHEN • ORDER DIRECT •{" "}
                </textPath>
              </text>
            </svg>
            <UtensilsCrossed />
          </div>
        )}
        {cafe && (
          <span className="rk-sun" aria-hidden="true">
            ✳
          </span>
        )}
      </div>
    </div>
  );
}
