import { createFileRoute, Outlet } from "@tanstack/react-router";

export const Route = createFileRoute("/inbill")({
  component: () => <Outlet />,
});
