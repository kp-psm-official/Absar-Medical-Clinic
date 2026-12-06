import { prisma } from "@/lib/prisma";
import type { DeptChannel } from "@/lib/notifications";

export default async function DeptNotifications({
  dept,
  backPath,
}: {
  dept: DeptChannel;
  backPath: string;
}) {
  const items = await prisma.workflowNotification.findMany({
    where: { toDept: dept, read: false },
    orderBy: { createdAt: "desc" },
    take: 8,
  });

  if (items.length === 0) return null;

  return (
    <div className="bg-sky-50 border border-sky-200 rounded-xl p-4 space-y-2 no-print">
      <div className="flex items-center justify-between">
        <h2 className="text-sm font-extrabold text-sky-950 uppercase tracking-wide">
          Department Notifications ({items.length})
        </h2>
      </div>
      <ul className="divide-y divide-sky-200/70 text-sm">
        {items.map((n) => (
          <li key={n.id} className="py-2 flex flex-wrap items-center justify-between gap-2">
            <div>
              <span className="font-bold text-sky-950">{n.title}</span>
              <span className="text-sky-900 block text-xs">
                From {n.fromDept} &middot; {n.message} &middot; {n.createdAt.toLocaleString()}
              </span>
            </div>
            <form action="/api/notifications/read" method="post">
              <input type="hidden" name="id" value={n.id} />
              <input type="hidden" name="back" value={backPath} />
              <button className="text-xs font-bold bg-white border border-sky-300 text-sky-900 px-2.5 py-1 rounded-lg hover:bg-sky-100">
                Dismiss
              </button>
            </form>
          </li>
        ))}
      </ul>
    </div>
  );
}
