import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  images: {
    formats: ['image/avif', 'image/webp'],
    deviceSizes: [640, 750, 828, 1080, 1200, 1920, 2048],
  },
  /**
   * Anciennes adresses de l'ancien site WordPress, encore connues de Google : redirection
   * permanente (308) vers la page qui les remplace, pour ne pas perdre leur référencement.
   * Les autres URL WordPress (wp-*.php, wp-admin…) n'ont pas d'équivalent : un 404 est la
   * bonne réponse, Google les oublie de lui-même.
   */
  async redirects() {
    return [
      { source: "/developpement-erp", destination: "/#accompagnement", permanent: true },
      { source: "/politique-de-confidentialite", destination: "/politique-confidentialite", permanent: true },
    ];
  },
  async headers() {
    return [
      {
        source: "/:all*(svg|png|jpg|webp|mp4|glb|woff|woff2)",
        headers: [
          {
            key: "Cache-Control",
            value: "public, max-age=31536000, immutable",
          },
        ],
      },
    ];
  },
};

export default nextConfig;
