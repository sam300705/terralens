export const assamCase = {
  version: 1,
  id: "assam-2012",
  title: "Brahmaputra flood review",
  location: "Near Tezpur, Assam, India",
  attribution: "NASA Earth Observatory, using data from the LANCE MODIS Rapid Response Team at NASA GSFC.",
  sourceUrl: "https://science.nasa.gov/earth/earth-observatory/flooding-in-northeastern-india-78425/",
  limitation: "These false-color images are for visual comparison only. They are not verified georeferenced imports or a validated flood-extent layer.",
  scenes: [
    { role: "Reference", date: "18 June 2012", dateISO: "2012-06-18", sensor: "Terra MODIS", image: "/scenes/assam-2012/reference.jpg", alt: "False-color view of the Brahmaputra near Tezpur before the flood comparison." },
    { role: "Event scene", date: "2 July 2012", dateISO: "2012-07-02", sensor: "Aqua MODIS", image: "/scenes/assam-2012/event.jpg", alt: "False-color view of the same area during the flood event." },
  ],
} as const;
