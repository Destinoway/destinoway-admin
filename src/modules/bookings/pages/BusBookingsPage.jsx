"use client";

import { usePermission } from "@/modules/shared/hooks/usePermission";
import { Alert, Button, Card, Empty, Space, Table, Tag } from "antd";
import { useState } from "react";
import { useBusBookings } from "../hooks/useBookings";
import { busAmount, busJourney, busSeats, busStatus } from "./busBookingDisplay";

const statusColumn = (title, dataIndex) => ({
  title,
  dataIndex,
  render: (value) => value == null ? "—" : <Tag>{busStatus(value)}</Tag>,
});

const columns = [
  { title: "Booking ID", dataIndex: "bookingId" },
  {
    title: "Journey",
    key: "journey",
    render: (_, record) => {
      const { route, date } = busJourney(record);
      return <Space orientation="vertical" size={0}><span>{route}</span>{date && <span>{date}</span>}</Space>;
    },
  },
  { title: "Seats", key: "seats", render: (_, record) => busSeats(record) },
  {
    title: "Amount",
    key: "amount",
    align: "right",
    render: (_, record) => busAmount(record.amount ?? record.totalAmount ?? record.fareBreakdown?.finalPayable, record.currency),
  },
  statusColumn("Payment status", "paymentStatus"),
  statusColumn("Supplier status", "supplierStatus"),
  { title: "PNR", key: "pnr", render: (_, record) => record.supplierPnr ?? record.pnr ?? "—" },
  statusColumn("Cancellation status", "cancellationStatus"),
  {
    title: "Action",
    key: "action",
    render: (_, { bookingId }) => (
      <Button
        size="small"
        disabled={!bookingId}
        href={bookingId ? `/dashboard/bookings/bus/${encodeURIComponent(bookingId)}` : undefined}
      >
        View Booking
      </Button>
    ),
  },
];

export default function BusBookingsPage() {
  const { canRead } = usePermission("Bookings");
  const [params, setParams] = useState({ page: 1, limit: 20 });
  const { data, error, isError, isFetching, refetch } = useBusBookings(params, canRead);

  if (!canRead) return <Empty description="No permission to view bookings" />;

  return (
    <Card
      title="Bus bookings"
      extra={<Button onClick={() => refetch()} loading={isFetching}>Refresh</Button>}
    >
      {isError && (
        <Alert
          className="mb-4"
          type="error"
          showIcon
          title="Could not load bus bookings"
          description={error?.response?.data?.message || error?.message}
        />
      )}
      <Table
        rowKey="bookingId"
        columns={columns}
        dataSource={data?.bookings ?? []}
        loading={isFetching}
        scroll={{ x: 1100 }}
        pagination={{
          current: params.page,
          pageSize: params.limit,
          total: data?.pagination?.total ?? data?.pagination?.totalRecords ?? data?.pagination?.totalItems ?? 0,
          showSizeChanger: true,
          onChange: (page, limit) => setParams({ page: limit === params.limit ? page : 1, limit }),
        }}
        locale={{ emptyText: "No bus bookings found" }}
      />
    </Card>
  );
}
