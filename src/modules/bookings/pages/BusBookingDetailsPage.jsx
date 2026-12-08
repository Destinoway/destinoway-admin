"use client";

import { usePermission } from "@/modules/shared/hooks/usePermission";
import { Alert, Button, Card, Descriptions, Empty, Spin, Table } from "antd";
import Link from "next/link";
import { useBusBooking } from "../hooks/useBookings";
import { busAmount, busJourney, busSeats, busStatus } from "./busBookingDisplay";

const display = (value) => value == null || value === "" ? "—" : value;
const seatName = (record) => record.seatName ?? record.seatNumber ?? record.seatNo ?? record.seat;
const seat = (record) => display(seatName(record));
const passenger = (record) => {
  const person = record.passenger ?? record;
  return display(person.name ?? person.passengerName ??
    [person.title, person.firstName, person.lastName].filter(Boolean).join(" "));
};

const passengerColumns = [
  { title: "Passenger", key: "passenger", render: (_, record) => passenger(record) },
  { title: "Seat", key: "seat", render: (_, record) => seat(record) },
  { title: "Age", dataIndex: "age", render: display },
  { title: "Gender", dataIndex: "gender", render: display },
];

const ticketColumns = [
  { title: "Seat", key: "seat", render: (_, record) => seat(record) },
  { title: "Passenger", key: "passenger", render: (_, record) => passenger(record) },
  { title: "Ticket number", key: "ticket", render: (_, record) => display(record.ticketNumber ?? record.ticketNo ?? record.ticketId) },
  { title: "PNR", key: "pnr", render: (_, record) => display(record.pnr ?? record.supplierPnr) },
  { title: "Status", dataIndex: "status", render: busStatus },
];

function DetailCard({ title, fields }) {
  return (
    <Card title={title}>
      <Descriptions
        column={{ xs: 1, sm: 2, lg: 3 }}
        items={fields.map(([label, value]) => ({ key: label, label, children: display(value) }))}
      />
    </Card>
  );
}

export default function BusBookingDetailsPage({ bookingId }) {
  const { canRead } = usePermission("Bookings");
  const { data: booking, isLoading, isError, error, refetch } = useBusBooking(bookingId, canRead);

  if (!canRead) return <Empty description="No permission to view bookings" />;

  const journey = booking ? busJourney(booking) : {};
  const contact = booking?.contact ?? booking?.contactInfo ?? {};
  const contactName = contact.name?.trim() || [contact.firstName, contact.lastName].filter(Boolean).join(" ").trim();
  const fare = booking?.fareBreakdown ?? {};
  const currency = booking?.currency ?? fare.currency;
  const payment = booking?.payment ?? {};
  const passengers = Array.isArray(booking?.passengers) ? booking.passengers : [];
  const tickets = [...(booking?.seatTickets ?? []), ...(booking?.tickets ?? [])];
  const ticketsBySeat = new Map(tickets.map((ticket) => [seatName(ticket), ticket]));
  const passengersBySeat = new Map(passengers.map((person) => [seatName(person), person]));
  const bookedSeats = new Set([...(booking?.seatNames ?? []), ...passengersBySeat.keys(), ...ticketsBySeat.keys()]);
  const ticketRows = [...bookedSeats].filter((name) => name != null).map((name) => {
    const ticket = ticketsBySeat.get(name);
    const person = passengersBySeat.get(name);
    return {
      ...ticket,
      seatName: name,
      passenger: ticket?.passenger ?? person ?? ticket,
      ticketNumber: ticket?.ticketNumber ?? ticket?.ticketNo ?? ticket?.ticketId ?? person?.ticketNumber,
      pnr: ticket?.pnr ?? ticket?.supplierPnr ?? booking.supplierPnr ?? booking.pnr,
      status: ticket?.status ?? booking.supplierStatus,
    };
  });

  return (
    <div className="space-y-4">
      <Link href="/dashboard/bookings?type=bus" className="inline-block underline">Back to Bus bookings</Link>
      <h1 className="m-0 text-2xl font-semibold">Bus booking {bookingId}</h1>
      {isLoading && <Spin />}
      {isError && (
        <Alert
          type="error"
          showIcon
          title="Could not load bus booking"
          description={error?.response?.data?.message || error?.message}
          action={<Button size="small" onClick={() => refetch()}>Retry</Button>}
        />
      )}
      {booking && (
        <>
          <DetailCard title="Journey and booking status" fields={[
            ["Route", journey.route],
            ["Travel date", journey.date],
            ["Operator", booking.journey?.operatorName ?? booking.operatorName],
            ["Boarding point", booking.journey?.boardingPoint?.name ?? booking.boardingPoint?.name],
            ["Dropping point", booking.journey?.droppingPoint?.name ?? booking.droppingPoint?.name],
            ["Seats", busSeats(booking)],
            ["PNR", booking.supplierPnr ?? booking.pnr],
            ["Booking reference", booking.bookingReferenceNo],
            ["Payment status", busStatus(booking.paymentStatus)],
            ["Supplier status", busStatus(booking.supplierStatus)],
            ["Cancellation status", busStatus(booking.cancellationStatus)],
          ]} />
          <DetailCard title="Contact" fields={[
            [contactName ? "Name" : "Lead passenger", contactName || (passengers[0] ? passenger(passengers[0]) : null)],
            ["Email", contact.email],
            ["Phone", contact.phone ?? contact.mobile],
          ]} />
          <Card title="Passengers">
            <Table
              rowKey={(record) => record._id ?? record.passengerId ?? `${seat(record)}-${passenger(record)}`}
              dataSource={passengers}
              columns={passengerColumns}
              pagination={false}
              scroll={{ x: true }}
            />
          </Card>
          <Card title="Seat-wise tickets">
            <Table
              rowKey={seatName}
              dataSource={ticketRows}
              columns={ticketColumns}
              locale={{ emptyText: "No seat details available for this booking." }}
              pagination={false}
              scroll={{ x: true }}
            />
          </Card>
          <DetailCard title="Fare breakdown" fields={[
            ["Ticket fare", busAmount(fare.ticketFare, currency)],
            ["GST", busAmount(fare.gstAmount, currency)],
            ["Coupon discount", busAmount(fare.couponDiscount, currency)],
            ["Final payable", busAmount(fare.finalPayable ?? booking.amount ?? booking.totalAmount, currency)],
          ]} />
          <DetailCard title="Payment references" fields={[
            ["Razorpay order ID", booking.razorpayOrderId ?? payment.razorpayOrderId ?? payment.orderId ?? booking.checkout?.orderId],
            ["Razorpay payment ID", booking.razorpayPaymentId ?? payment.razorpayPaymentId ?? payment.paymentId],
            ["Refund ID", booking.refundId ?? booking.razorpayRefundId ?? payment.refundId ?? booking.refund?.refundId],
          ]} />
        </>
      )}
    </div>
  );
}
