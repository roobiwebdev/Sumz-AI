import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { z } from "zod";
import { ChatWorkspace } from "@/components/app/chat/chat-workspace";
import { loadThreadMessages } from "@/server/chat/threads";
import { loadChatPageData } from "../load";

export const metadata: Metadata = { title: "Chat" };

export default async function ChatThreadPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!z.string().uuid().safeParse(id).success) notFound();
  const { userId, workspace } = await loadChatPageData();
  const messages = await loadThreadMessages(userId, id);
  if (!messages) notFound();
  return <ChatWorkspace {...workspace} threadId={id} initialMessages={messages} isNew={false} />;
}
