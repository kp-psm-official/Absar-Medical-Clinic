import type { MetadataRoute } from "next";

export default function sitemap(): MetadataRoute.Sitemap {
  const base = "https://absar-medical-clinic.vercel.app";
  const routes = [
    "",
    "/about",
    "/doctors",
    "/departments",
    "/laboratory",
    "/pharmacy-info",
    "/fees",
    "/patient-info",
    "/appointments",
    "/contact",
  ];
  return routes.map((route) => ({
    url: `${base}${route}`,
    lastModified: new Date(),
    changeFrequency: route === "" || route === "/appointments" ? "weekly" : "monthly",
    priority: route === "" ? 1 : 0.8,
  }));
}
