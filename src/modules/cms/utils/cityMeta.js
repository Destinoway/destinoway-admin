export function normalizeCityMeta(city, destinationId) {
  if (!city) return city;

  const lat = city.coordinates?.lat ?? city.latitude ?? city.geoCode?.lat;
  const long =
    city.coordinates?.long ?? city.coordinates?.lng ?? city.longitude ??
    city.geoCode?.long ?? city.geoCode?.lng;

  return {
    ...city,
    destination: city.destination || city.displayName || city.name || city.city,
    destinationId: city.destinationId || destinationId,
    coordinates: { ...city.coordinates, lat: lat ?? null, long: long ?? null },
  };
}
