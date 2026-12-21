/** 自锚点向东、向北偏移米数，返回 [lng, lat, alt] */
export function offsetEastNorth(anchor, eastMeters, northMeters, altitude = 0) {
  const [lng, lat] = anchor;
  const latRad = (lat * Math.PI) / 180;
  const metersPerDegLat = 111_320;
  const metersPerDegLng = 111_320 * Math.cos(latRad);
  return [
    lng + eastMeters / metersPerDegLng,
    lat + northMeters / metersPerDegLat,
    altitude,
  ];
}