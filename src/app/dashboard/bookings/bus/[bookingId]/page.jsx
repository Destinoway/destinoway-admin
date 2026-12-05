import BusBookingDetailsPage from "@/modules/bookings/pages/BusBookingDetailsPage";

export default async function Page({ params }) {
  const { bookingId } = await params;
  return <BusBookingDetailsPage bookingId={bookingId} />;
}
