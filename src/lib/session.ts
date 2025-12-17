import { getServerSession } from "next-auth";
import {authOptions} from "./auth"; // adjust path if needed

export async function getAuthSession() {
  return await getServerSession(authOptions);
}
