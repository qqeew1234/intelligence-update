import { permanentRedirect } from "next/navigation";

export default function HomeRedirectPage() {
  permanentRedirect("/ai");
}
