import { jsonResponse } from "@/lib/http";
import { listUsers } from "@/lib/store";

export async function GET() {
  const users = listUsers();
  return jsonResponse({ users });
}
