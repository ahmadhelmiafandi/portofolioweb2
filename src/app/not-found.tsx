"use client";

import Link from "next/link";
import { m } from "framer-motion";
import { Home, ArrowLeft } from "lucide-react";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";

export default function NotFound() {
  return (
    <>
      <Navbar />
      <main
        style={{
          minHeight: "100vh",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          padding: "120px 24px 80px",
          background:
            "linear-gradient(180deg, var(--sky-top) 0%, var(--sky-mid) 55%, var(--sky-bottom) 100%)",
          position: "relative",
          overflow: "hidden",
        }}
      >
        <div
          style={{
            position: "relative",
            zIndex: 1,
            textAlign: "center",
            maxWidth: 580,
          }}
        >
          <m.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.55 }}
          >
            <div
              className="font-serif-editorial"
              style={{
                fontSize: "clamp(108px, 20vw, 172px)",
                fontWeight: 700,
                lineHeight: 0.95,
                color: "#faf7ef",
                letterSpacing: "-0.04em",
                marginBottom: 18,
                textShadow: "0 14px 40px rgba(6,15,32,0.35)",
              }}
            >
              404
            </div>
          </m.div>

          <m.h1
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.12 }}
            className="font-serif-editorial"
            style={{
              fontSize: "clamp(26px, 4vw, 36px)",
              fontWeight: 600,
              marginBottom: 14,
              color: "#faf7ef",
            }}
          >
            Halaman Tidak Ditemukan
          </m.h1>

          <m.p
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
            style={{
              color: "rgba(250, 247, 239, 0.82)",
              fontSize: 16,
              lineHeight: 1.68,
              marginBottom: 34,
            }}
          >
            Oops! Halaman yang Anda cari tidak ditemukan atau telah dipindahkan.
            Silakan kembali ke beranda.
          </m.p>

          <m.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.28 }}
            style={{
              display: "flex",
              gap: 12,
              justifyContent: "center",
              flexWrap: "wrap",
            }}
          >
            <Link href="/" className="btn-pill-light">
              <Home size={16} />
              <span>Kembali ke Beranda</span>
            </Link>
            <button
              type="button"
              onClick={() => window.history.back()}
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: 8,
                padding: "14px 24px",
                borderRadius: 9999,
                background: "rgba(10, 22, 40, 0.36)",
                border: "1px solid rgba(255,255,255,0.28)",
                color: "#faf7ef",
                fontWeight: 600,
                fontSize: 14,
                cursor: "pointer",
              }}
            >
              <ArrowLeft size={16} />
              <span>Halaman Sebelumnya</span>
            </button>
          </m.div>
        </div>
      </main>
      <Footer />
    </>
  );
}
