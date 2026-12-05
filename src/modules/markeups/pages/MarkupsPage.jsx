"use client";
import { PlusOutlined } from "@ant-design/icons";

import { usePermission } from "@/modules/shared/hooks/usePermission";
import { Button, Card, Descriptions, Empty, Space } from "antd";
import { useCallback, useMemo, useState } from "react";
import { useDebounce } from "use-debounce";
import MarkupFilters from "../componants/MarkupFilters";
import MarkupFormModal from "../componants/MarkupFormModal";
import MarkupTable from "../componants/MarkupTable";
import { useBusMarkup, useMarkups } from "../hooks/useMarkups";

export default function MarkupsPage() {
  const [open, setOpen] = useState(false);
  const [editData, setEditData] = useState(null);
  const [isTaxEdit, setIsTaxEdit] = useState(false);
  const [initialLevel, setInitialLevel] = useState(undefined);
  const [search, setSearch] = useState("");
  const [levelFilter, setLevelFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");

  const [page, setPage] = useState(1);

  const { canRead, canCreate, canEdit, canDelete, isAdmin } =
    usePermission("Markups");

  const canFetch = canRead || isAdmin;
  const showBusMarkup = canFetch && levelFilter !== "serviceTax";
  const { settings: busMarkup } = useBusMarkup(showBusMarkup);

  const [limit, setLimit] = useState(10);
  const [debouncedSearch] = useDebounce(search, 500);
  const showSearch = !["all", "worldwide"].includes(levelFilter);
  const hasActiveFilters =
    statusFilter !== "all" || levelFilter !== "all" || search?.trim();

  // ================= RESET =================

  const handleResetFilters = useCallback(() => {
    setPage(1);
    setStatusFilter("all");
    setLevelFilter("all");
    setSearch("");
  }, []);

  const showServiceTaxes = () => {
    handleResetFilters();
    setLevelFilter("serviceTax");
  };

  // ================= API =================

  const queryParams = useMemo(
    () => ({
      page,
      limit,

      ...(statusFilter !== "all" && {
        isActive: statusFilter,
      }),

      ...(levelFilter !== "all" && {
        level: levelFilter,
      }),

      ...(showSearch &&
        search.trim() &&
        debouncedSearch && {
          search: debouncedSearch,
        }),
    }),
    [page, limit, statusFilter, levelFilter, showSearch, search, debouncedSearch],
  );

  const {
    markups,
    meta,
    isLoading,

    taxes,
    taxMeta,
    taxLoading,

    deleteMarkup,
    updateStatus,
    deleteTax,
    updateTaxStatus,
  } = useMarkups(queryParams, canFetch);

  // ================= EDIT =================

  const handleEdit = useCallback((record, isTax = false) => {
    setEditData(record);
    setIsTaxEdit(isTax);
    setOpen(true);
  }, []);

  const openMarkupForm = (level) => {
    setEditData(null);
    setIsTaxEdit(false);
    setInitialLevel(level);
    setOpen(true);
  };

  return (
    <>
      <Card
        title={
          levelFilter === "serviceTax"
            ? "Service Tax Management"
            : "Markup Management"
        }
        extra={
          <Space wrap>
            {canFetch && levelFilter !== "serviceTax" && (
              <Button onClick={showServiceTaxes}>Service Tax</Button>
            )}
            {canCreate && (
              <Button
                type="primary"
                icon={<PlusOutlined />}
                onClick={() => openMarkupForm(levelFilter === "serviceTax" ? "serviceTax" : undefined)}
              >
                {levelFilter === "serviceTax" ? "Create Tax" : "Create Markup"}
              </Button>
            )}
          </Space>
        }
      >
        {showBusMarkup && (
          <Card
            size="small"
            title="Bus Markup"
            className="mb-4"
            loading={busMarkup.isPending}
            extra={canEdit && <Button onClick={() => openMarkupForm("busMarkup")}>Edit Bus Markup</Button>}
          >
            {busMarkup.isError ? (
              <span role="status">Unable to load bus markup.</span>
            ) : busMarkup.data && (
              <Descriptions size="small" column={{ xs: 1, sm: 2 }} items={[
                { key: "fixed", label: "Fixed per seat", children: `₹${busMarkup.data.flatMarkup.toLocaleString("en-IN")}` },
                { key: "percent", label: "Percentage", children: `${busMarkup.data.markupPercent}%` },
              ]} />
            )}
          </Card>
        )}

        {/* FILTERS */}

        <MarkupFilters
          statusFilter={statusFilter}
          setStatusFilter={setStatusFilter}
          levelFilter={levelFilter}
          setLevelFilter={setLevelFilter}
          search={search}
          setSearch={setSearch}
          showSearch={showSearch}
          hasActiveFilters={hasActiveFilters}
          handleResetFilters={handleResetFilters}
        />

        {/* TABLE */}

        {canFetch ? (
          <MarkupTable
            markups={markups}
            levelFilter={levelFilter}
            meta={meta}
            page={page}
            limit={limit}
            setPage={setPage}
            setLimit={setLimit}
            isLoading={isLoading}
            deleteMarkup={deleteMarkup}
            updateStatus={updateStatus}
            handleEdit={handleEdit}
            taxes={taxes}
            taxMeta={taxMeta}
            taxLoading={taxLoading}
            deleteTax={deleteTax}
            updateTaxStatus={updateTaxStatus}
            canEdit={canEdit || isAdmin}
            canDelete={canDelete || isAdmin}
          />
        ) : (
          <Empty description="No permission to view markups" />
        )}
      </Card>

      {/* MODAL */}

      {(canCreate || canEdit || isAdmin) && (
        <MarkupFormModal
          open={open}
          initialLevel={initialLevel}
          canCreate={canCreate}
          canReadBusMarkup={canRead}
          canSaveBusMarkup={canRead && canEdit}
          onTaxSaved={showServiceTaxes}
          setOpen={setOpen}
          editData={editData}
          isTaxEdit={isTaxEdit}
          setEditData={setEditData}
          setIsTaxEdit={setIsTaxEdit}
        />
      )}
    </>
  );
}
