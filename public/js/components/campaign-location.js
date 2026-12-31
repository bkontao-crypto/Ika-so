/** Adresse de la page où une campagne est diffusée, selon les mêmes filtres que la page des annonces (null si aucune page). */
export function campaignLocation(row) {
  const { sponsored_placement: slot, sponsored_city: city, sponsored_neighborhood: hood, sponsored_category: category } = row;
  const page = (params) => "#/annonces?" + new URLSearchParams(params);
  if (!slot || slot === "HOMEPAGE") return "#/";
  if (slot === "RECOMMENDATIONS") return "#/annonces";
  if (slot === "CATEGORY" && category) return page({ category, ...(city === "Kati" ? { zone: "Kati" } : hood ? { zone: hood } : {}) });
  if (slot === "CITY" && city === "Kati") return page({ zone: "Kati" });
  if (slot === "NEIGHBORHOOD" && city === "Bamako" && hood) return page({ zone: hood });
  return null;
}
