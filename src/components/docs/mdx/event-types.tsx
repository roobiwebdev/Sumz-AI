import { asMarkdown } from "fumadocs-core/server";
import { WEBHOOK_EVENTS, WEBHOOK_EVENT_TYPES } from "@/lib/events";
import { TEST_EVENT_TYPE } from "@/server/webhooks/endpoints";

const TEST_EVENT_DESCRIPTION = "Sent only when you press “Send test” on an endpoint. Always delivered, whatever the endpoint subscribes to.";

function eventRows(): { type: string; description: string }[] {
  return [
    ...WEBHOOK_EVENT_TYPES.map((type) => ({ type, description: WEBHOOK_EVENTS[type] })),
    { type: TEST_EVENT_TYPE, description: TEST_EVENT_DESCRIPTION },
  ];
}

/**
 * SOURCE OF TRUTH KEYWORDS: EventTypes, webhook event list, WEBHOOK_EVENTS table, webhook.test, event docs
 * WHAT:  The table of webhook event types, built from WEBHOOK_EVENTS plus the test event.
 * WHY:   Adding an event in src/lib/events.ts updates the docs (page, search and llms) without editing MDX.
 * WHERE: content/docs/webhooks/event-types.mdx.
 */
export function EventTypes() {
  const rows = eventRows();
  if (asMarkdown()) return `| Event | When |\n| --- | --- |\n${rows.map((row) => `| \`${row.type}\` | ${row.description} |`).join("\n")}\n\n`;
  return (
    <table>
      <thead>
        <tr>
          <th>Event</th>
          <th>When</th>
        </tr>
      </thead>
      <tbody>
        {rows.map((row) => (
          <tr key={row.type}>
            <td>
              <code>{row.type}</code>
            </td>
            <td>{row.description}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
