import api from "@/services/api";

export const getHotelBookings = async (params = {}) => {
  const res = await api.get("/admin/hotel-bookings", { params });
  return res.data;
};

export const getHotelBookingByReference = async (bookingRef) => {
  const res = await api.get(
    `/admin/hotel-bookings/${encodeURIComponent(bookingRef)}`,
  );
  return res.data;
};

export async function getBusBookings(params, signal) {
  const { data } = await api.get("/admin/bus-bookings", {
    params,
    signal,
    skipToast: true,
  });
  if (data?.success === false || !Array.isArray(data?.data?.bookings)) {
    throw new Error(data?.message || "Unable to load bus bookings.");
  }
  return data.data;
}

export async function getBusBooking(bookingId, signal) {
  const { data } = await api.get(
    `/admin/bus-bookings/${encodeURIComponent(bookingId)}`,
    { signal, skipToast: true },
  );
  if (data?.success === false || !data?.data) {
    throw new Error(data?.message || "Unable to load bus booking details.");
  }
  return data.data;
}
