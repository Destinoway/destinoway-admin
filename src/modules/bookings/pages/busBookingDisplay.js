export const busStatus = (value) => value == null ? "—" : String(value).replaceAll("_", " ");

export function busAmount(value, currency = "INR") {
  if (value == null || value === "" || !Number.isFinite(Number(value))) return "—";
  const code = /^[A-Z]{3}$/.test(currency) ? currency : "INR";
  return new Intl.NumberFormat("en-IN", { style: "currency", currency: code }).format(Number(value));
}

const placeName = (place) =>
  typeof place === "string" ? place : place?.cityName ?? place?.name;

export function busJourney(booking) {
  const journey = booking.journey ?? {};
  const from = placeName(journey.from ?? journey.origin ?? journey.source ?? booking.from ?? booking.sourceCity);
  const to = placeName(journey.to ?? journey.destination ?? booking.to ?? booking.destinationCity);
  return {
    route: typeof journey === "string" ? journey : [from, to].filter(Boolean).join(" → ") || "—",
    date: booking.journeyDate ?? journey.departureDate ?? journey.travelDate ?? journey.date ?? booking.departureDate ?? booking.travelDate,
  };
}

export function busSeats(booking) {
  const seats = booking.seatNames ?? booking.seats;
  if (!Array.isArray(seats)) return seats ?? booking.seatCount ?? "—";
  return seats.map((seat) => typeof seat === "object" ? seat?.seatName ?? seat?.seatNumber ?? seat?.id : seat)
    .filter((seat) => seat != null).join(", ") || "—";
}
