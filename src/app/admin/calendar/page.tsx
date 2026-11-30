import { getCalendarItems } from "@/lib/calendar";
import { getLaunchDate } from "@/lib/settings";
import { PageHeader } from "@/components/ui";
import { CalendarBoard } from "./calendar-board";
import { createPost } from "../posts/actions";
import { createSocial } from "../social/actions";
import { createEmail } from "../emails/actions";

export default async function CalendarPage() {
  const [items, launch] = await Promise.all([getCalendarItems(), getLaunchDate()]);
  return (
    <>
      <PageHeader title="Launch calendar" description="Everything going live, by date. Drag items to reschedule; click a day to add something." />
      <CalendarBoard
        items={items}
        launchDate={launch?.toISOString() ?? null}
        createActions={{ post: createPost, social: createSocial, email: createEmail }}
      />
    </>
  );
}
