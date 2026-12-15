"use client";

// Last-resort error page when the root layout itself fails. Keeps its own <html>.
export default function GlobalError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <html lang="en-GB">
      <body
        style={{
          background: "#0a0c0f",
          color: "#f1f3f6",
          fontFamily: "system-ui, sans-serif",
          display: "grid",
          placeItems: "center",
          minHeight: "100vh",
          margin: 0,
        }}
      >
        <div style={{ textAlign: "center", padding: 24 }}>
          <h1 style={{ fontSize: 20 }}>DJ SetPrep hit a problem</h1>
          <p style={{ color: "#9098a6", fontSize: 14 }}>Your saved data has not been changed.</p>
          <button
            onClick={reset}
            style={{
              marginTop: 12,
              background: "#2f86ff",
              color: "#fff",
              border: 0,
              borderRadius: 6,
              padding: "10px 18px",
              fontSize: 14,
              cursor: "pointer",
            }}
          >
            Try again
          </button>
        </div>
      </body>
    </html>
  );
}
