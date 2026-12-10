"use client";

import { notFound } from "next/navigation";
import { PagePlaceholder } from "@/components/app/PagePlaceholder";
import { CardGridSkeleton } from "@/components/app/PageSkeletons";
import { useViewer } from "@/hooks/useViewer";

/** Admins only; everyone else gets a 404 (RLS protects the data either way). */
export default function AdminPage() {
  const { data: viewer, isPending } = useViewer();
  if (isPending) return <CardGridSkeleton count={3} />;
  if (viewer?.profile.role !== "admin") notFound();
  return <PagePlaceholder page="admin" />;
}
