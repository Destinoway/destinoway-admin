"use client";

import { useQuery } from "@tanstack/react-query";
import { AutoComplete } from "antd";
import { useState } from "react";
import { useDebounce } from "use-debounce";
import { searchBusStations } from "../api/popularRoutes.service";

export default function BusStationAutocomplete({ type, active, ...props }) {
  const [search, setSearch] = useState("");
  const [term] = useDebounce(search, 300);
  const canSearch = active && search.length >= 2 && search === term;
  const stations = useQuery({
    queryKey: ["busStations", type, term],
    queryFn: ({ signal }) => searchBusStations({ term, type, signal }),
    enabled: canSearch,
    retry: false,
    refetchOnWindowFocus: false,
  });

  let options = [];
  if (canSearch) {
    if (stations.isFetching || stations.isError || !stations.data?.length) {
      const label = stations.isFetching
        ? "Searching stations…"
        : stations.isError
          ? "Could not load stations"
          : "No matching stations";
      options = [{ value: "", label, disabled: true }];
    } else {
      options = stations.data.map((name) => ({ value: name }));
    }
  }

  return (
    <AutoComplete
      {...props}
      options={options}
      showSearch={{
        filterOption: false,
        onSearch: (value) => setSearch(value.trim()),
      }}
      onSelect={() => setSearch("")}
    />
  );
}
