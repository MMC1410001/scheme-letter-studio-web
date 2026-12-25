import { createFileRoute, Outlet } from "@tanstack/react-router";

export const Route = createFileRoute("/scheme")({
  component: () => <Outlet />,
});