"use client";

import { useParams } from "next/navigation";
import { SearchDetail } from "@/components/app/search/SearchDetail";

export default function SearchResultPage() {
  const { id } = useParams<{ id: string }>();
  return <SearchDetail id={Number(id)} />;
}
