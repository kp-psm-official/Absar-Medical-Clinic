import type { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: "*",
        allow: [
          "/",
          "/about",
          "/doctors",
          "/departments",
          "/laboratory",
          "/pharmacy-info",
          "/fees",
          "/patient-info",
          "/appointments",
          "/contact",
        ],
        disallow: [
          "/dashboard",
          "/admin",
          "/reception",
          "/doctor",
          "/lab",
          "/billing",
          "/pharmacy",
          "/setup",
          "/direct",
          "/lab-report",
          "/staff-login",
          "/api/",
        ],
      },
    ],
    sitemap: "https://absar-medical-clinic.vercel.app/sitemap.xml",
  };
}
