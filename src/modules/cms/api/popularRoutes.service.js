import api from "@/services/api";

const routesPath = "/admin/bus/popular-routes";
const routePath = (id) => `${routesPath}/${encodeURIComponent(id)}`;
const options = { skipLoader: true, skipToast: true };

export async function getPopularRoutes() {
  const { data } = await api.get(routesPath, options);
  const result = data?.data ?? data;
  const routes = result?.routes ?? result?.popularRoutes ?? result;

  if (!Array.isArray(routes)) {
    throw new Error("The popular routes API returned an unexpected response.");
  }

  return routes;
}

export function savePopularRoute({ id, fields }) {
  return api.post(id == null ? routesPath : routePath(id), fields, options);
}

export function deletePopularRoute(id) {
  return api.delete(routePath(id), options);
}

export async function searchBusStations({ term, type, signal }) {
  const { data } = await api.post(
    "/bus/stations",
    { term, type },
    {
      ...options,
      signal,
    },
  );
  const result = data?.data ?? data;
  const stations = result?.stations ?? result;

  if (!Array.isArray(stations)) {
    throw new Error("The stations API returned an unexpected response.");
  }

  return [
    ...new Set(
      stations
        .map((station) =>
          typeof station === "string"
            ? station
            : (station?.name ??
              station?.stationName ??
              station?.cityName ??
              station?.city),
        )
        .filter((name) => typeof name === "string" && name.trim())
        .map((name) => name.trim()),
    ),
  ];
}
