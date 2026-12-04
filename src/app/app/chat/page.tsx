import type { Metadata } from "next";
import { ChatWorkspace } from "@/components/app/chat/chat-workspace";
import { loadChatPageData } from "./load";

export const metadata: Metadata = { title: "Chat" };

export default async function NewChatPage() {
  const { workspace } = await loadChatPageData();
  return <ChatWorkspace {...workspace} threadId={crypto.randomUUID()} initialMessages={[]} isNew />;
}
