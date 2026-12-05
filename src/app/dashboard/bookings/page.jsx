import BookingsPage from "@/modules/bookings/pages/BookingsPage";
import BusBookingsPage from "@/modules/bookings/pages/BusBookingsPage";
import Link from "next/link";

export default async function Page({ searchParams }) {
  const { type } = await searchParams;
  const isBus = type === "bus";
  return (
    <>
      <nav aria-label="Booking type" className="mb-4 flex gap-4 text-sm font-semibold">
        <Link href="/dashboard/bookings" aria-current={!isBus ? "page" : undefined} className={!isBus ? "underline" : undefined}>
          Hotel
        </Link>
        <Link href="/dashboard/bookings?type=bus" aria-current={isBus ? "page" : undefined} className={isBus ? "underline" : undefined}>
          Bus
        </Link>
      </nav>
      {isBus ? <BusBookingsPage /> : <BookingsPage />}
    </>
  );
}
