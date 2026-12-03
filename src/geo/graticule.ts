import { featureCollection, lineString } from "@turf/turf";

export const graticule = featureCollection([
  ...Array.from({ length: 23 }, (_, index) => {
    const longitude = (index - 11) * 15;
    return lineString([[longitude, -80], [longitude, 80]]);
  }),
  ...Array.from({ length: 11 }, (_, index) => {
    const latitude = (index - 5) * 15;
    return lineString(Array.from({ length: 25 }, (_, step) => [step * 15 - 180, latitude]));
  }),
]);
