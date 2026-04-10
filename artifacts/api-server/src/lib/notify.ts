import { db } from "@workspace/db";
import { notificationsTable } from "@workspace/db/schema";

export async function notifyUser(
  userId: number,
  title: string,
  body: string,
  type = "info",
): Promise<void> {
  await db.insert(notificationsTable).values({
    userId,
    title,
    body,
    type,
  });
}
