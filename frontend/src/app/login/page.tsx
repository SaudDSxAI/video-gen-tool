import { redirect } from "next/navigation";

// No login any more: the app runs only on this Mac.
export default function LoginPage() {
  redirect("/folders");
}
