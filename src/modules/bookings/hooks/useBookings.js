import { useQuery } from "@tanstack/react-query";
import {
  getBusBooking,
  getBusBookings,
  getHotelBookingByReference,
  getHotelBookings,
} from "../api/bookings.service";

export const useBusBookings = (params, enabled) =>
  useQuery({
    queryKey: ["admin-bus-bookings", params],
    queryFn: ({ signal }) => getBusBookings(params, signal),
    enabled,
    placeholderData: (previousData) => previousData,
  });

export const useBusBooking = (bookingId, enabled) =>
  useQuery({
    queryKey: ["admin-bus-booking", bookingId],
    queryFn: ({ signal }) => getBusBooking(bookingId, signal),
    enabled: enabled && Boolean(bookingId),
  });

export const useBookings = (params, enabled = true) =>
  useQuery({
    queryKey: ["hotel-bookings", params],
    queryFn: () => getHotelBookings(params),
    enabled,
    placeholderData: (previousData) => previousData,
  });

export const useBookingDetails = (bookingRef, enabled = true) =>
  useQuery({
    queryKey: ["hotel-booking", bookingRef],
    queryFn: () => getHotelBookingByReference(bookingRef),
    enabled: enabled && Boolean(bookingRef),
  });
