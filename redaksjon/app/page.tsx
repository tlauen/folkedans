import { redirect } from "next/navigation";
import { requireEditor } from "@/lib/auth";
import { editorStartPage } from "@/lib/domain";
export const dynamic = "force-dynamic";
export default async function Home() {
  redirect(editorStartPage(await requireEditor()));
}
