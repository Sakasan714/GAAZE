import Link from "next/link";
import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { ActionButton } from "@/components/action-form";
import { deleteSocial } from "../actions";
import { SocialEditor } from "./social-editor";

export default async function EditSocial({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [item, users] = await Promise.all([
    db.socialPost.findUnique({ where: { id } }),
    db.user.findMany({ select: { id: true, name: true }, orderBy: { name: "asc" } }),
  ]);
  if (!item) notFound();
  return (
    <>
      <div className="mb-4 flex items-center justify-between">
        <Link href="/admin/social" className="text-sm text-muted hover:text-ink">← Social board</Link>
        <ActionButton action={deleteSocial} fields={{ id }} variant="danger" confirm="Delete this social draft?">Delete</ActionButton>
      </div>
      <SocialEditor item={item} users={users} />
    </>
  );
}
