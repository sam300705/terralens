const catalogBase = "https://api.daac.asf.alaska.edu/services/search/param";

export const silcharCase = {
  version: 1,
  id: "silchar-2022",
  title: "Silchar radar evidence",
  location: "Silchar, Assam, India",
  status: "imagery-rendered" as const,
  point: { longitude: 92.79, latitude: 24.83 },
  acquisition: { platform: "Sentinel-1A", product: "High-resolution GRD", mode: "IW", relativeOrbit: 41, frame: 75, direction: "Ascending", polarization: "VV + VH" },
  render: {
    bounds: [92.74, 24.78, 92.85, 24.89],
    projection: "EPSG:3857",
    polarization: "VV",
    dbRange: [-25, 0],
    width: 465,
    height: 512,
    provider: "Microsoft Planetary Computer Sentinel-1 RTC",
    license: "CC BY 4.0",
    sourceUrl: "https://planetarycomputer.microsoft.com/dataset/sentinel-1-rtc",
  },
  scenes: [
    { role: "Earlier reference", date: "4 June 2022", acquiredAt: "2022-06-04T11:56:44Z", id: "S1A_IW_GRDH_1SDV_20220604T115644_20220604T115709_043513_053205_F404-GRD_HD", rtcId: "S1A_IW_GRDH_1SDV_20220604T115644_20220604T115709_043513_053205_rtc", image: "/scenes/silchar-2022/reference.webp" },
    { role: "Event observation", date: "16 June 2022", acquiredAt: "2022-06-16T11:56:45Z", id: "S1A_IW_GRDH_1SDV_20220616T115645_20220616T115710_043688_05373A_DFAB-GRD_HD", rtcId: "S1A_IW_GRDH_1SDV_20220616T115645_20220616T115710_043688_05373A_rtc", image: "/scenes/silchar-2022/event.webp" },
  ],
  sources: {
    catalog: `${catalogBase}?granule_list=S1A_IW_GRDH_1SDV_20220604T115644_20220604T115709_043513_053205_F404-GRD_HD,S1A_IW_GRDH_1SDV_20220616T115645_20220616T115710_043688_05373A_DFAB-GRD_HD&output=geojson`,
    event: "https://sentinel-asia.org/EO/2022/article20220615IN.html",
    method: "https://github.com/sam300705/terralens/blob/main/docs/radar-evidence.md",
  },
  attribution: "Copernicus Sentinel-1A product metadata, accessed through the Alaska Satellite Facility.",
  limits: "Both images show VV radar backscatter on the same display scale. Dark returns alone do not establish flooding, and the earlier date is not a verified dry baseline. Missing pixels are not evidence of dry land.",
} as const;
