"use client";

import { useEffect } from "react";
import { Logo } from "@/components/logo";

export default function GlobalError({
  error,
  retry,
}: {
  error: unknown;
  retry: () => void;
}) {
  useEffect(() => {
    console.error("Daros 360 Tools application error:", error);
  }, [error]);

  return (
    <html lang="en">
      <head>
        <title>Application Error | Daros 360 Tools</title>
      </head>
      <body
        style={{
          display: "grid",
          minHeight: "100vh",
          placeItems: "center",
          margin: 0,
          padding: "24px",
          backgroundColor: "#F3F4F6",
          color: "#1F2937",
          fontFamily: "Arial, sans-serif",
        }}
      >
        <main style={{ maxWidth: "32rem", textAlign: "center" }}>
          <Logo
            style={{
              width: "min(220px, 70vw)",
              height: "auto",
            }}
          />
          <h1 style={{ margin: "32px 0 12px", fontSize: "2rem" }}>
            Something went wrong
          </h1>
          <p style={{ lineHeight: 1.6 }}>
            Daros 360 Tools couldn&apos;t load the application. Please try
            again.
          </p>
          <button
            type="button"
            onClick={retry}
            style={{
              marginTop: "16px",
              border: 0,
              borderRadius: "12px",
              padding: "12px 20px",
              backgroundColor: "#2563EB",
              color: "#FFFFFF",
              fontSize: "1rem",
              fontWeight: 600,
              cursor: "pointer",
            }}
          >
            Try again
          </button>
        </main>
      </body>
    </html>
  );
}
