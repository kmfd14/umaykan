import { redirect } from "next/navigation";

export default function LegacyBoardRedirect() {
  redirect("/owner/board");
}
