import { RequestApp } from "@/components/RequestApp";
import { listUsers } from "@/lib/store";

export default function HomePage() {
  const users = listUsers();
  return <RequestApp users={users} />;
}
