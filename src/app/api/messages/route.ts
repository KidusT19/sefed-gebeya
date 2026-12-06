import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireSessionUser } from "@/lib/session";

export interface ApiMessage {
  id: string;
  conversationId: string;
  senderId?: string;
  senderName: string;
  receiverId?: string;
  sender?: "me" | "them";
  text: string;
  imageUrl?: string;
  isRead?: boolean;
  time: string;
  createdAt: number;
}

export interface ApiConversation {
  id: string;
  buyerId?: string;
  sellerId?: string;
  participantName: string;
  participantRole: "seller" | "merchant" | "buyer";
  participantKebele: string;
  participantPhone: string;
  itemTitle: string;
  itemPrice?: number;
  itemImage?: string;
  listingId?: string;
  quickReplies: string[];
  messages: ApiMessage[];
  updatedAt?: number;
}

export async function GET(req: Request) {
  const { user, errorResponse } = await requireSessionUser();
  if (errorResponse || !user) return errorResponse!;

  const userId = user.id;
  const { searchParams } = new URL(req.url);
  const conversationId = searchParams.get("conversationId");
  const markRead = searchParams.get("markRead") === "true";

  try {
    if (conversationId && markRead) {
      await prisma.chatMessage
        .updateMany({
          where: {
            conversationId,
            receiverId: userId,
            isRead: false,
          },
          data: { isRead: true },
        })
        .catch(() => {});
    }

    const unreadMsgs = await prisma.chatMessage
      .findMany({
        where: {
          receiverId: userId,
          isRead: false,
        },
        select: { senderId: true },
      })
      .catch(() => []);
    const unreadSendersCount = new Set(unreadMsgs.map((m) => m.senderId)).size;

    if (conversationId) {
      const dbMessages = await prisma.chatMessage.findMany({
        where: {
          conversationId,
          OR: [{ senderId: userId }, { receiverId: userId }],
        },
        orderBy: { createdAt: "asc" },
      });

      const parts = conversationId.split("_");
      const listingId = parts[1];
      const buyerIdFromId = parts[2];

      // Allow empty new conversation shell only if the user is the buyer in conv_{listingId}_{buyerId} or seller of listing
      if (dbMessages.length === 0 && buyerIdFromId && buyerIdFromId !== userId) {
        const listing = listingId
          ? await prisma.listing.findUnique({ where: { id: listingId }, select: { userId: true } })
          : null;
        if (!listing || listing.userId !== userId) {
          return NextResponse.json(
            { success: false, error: "Not authorized to access this conversation." },
            { status: 403 }
          );
        }
      }

      const formattedMessages: ApiMessage[] = dbMessages.map((m) => ({
        id: m.id,
        conversationId: m.conversationId,
        senderId: m.senderId,
        senderName: m.senderName,
        receiverId: m.receiverId || undefined,
        text: m.text,
        imageUrl: m.imageUrl || undefined,
        isRead: m.isRead,
        time: new Date(m.createdAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
        createdAt: new Date(m.createdAt).getTime(),
      }));

      return NextResponse.json({
        success: true,
        conversation: {
          id: conversationId,
          participantName: "Trader",
          participantRole: "seller",
          participantKebele: "Ethiopia",
          participantPhone: "",
          itemTitle: "Product Exchange",
          quickReplies: [],
          messages: formattedMessages,
        },
        unreadSendersCount,
      });
    }

    const allDbMsgs = await prisma.chatMessage.findMany({
      where: {
        OR: [{ senderId: userId }, { receiverId: userId }],
      },
      orderBy: { createdAt: "asc" },
    });

    const convMap = new Map<string, any[]>();
    for (const m of allDbMsgs) {
      if (!convMap.has(m.conversationId)) convMap.set(m.conversationId, []);
      convMap.get(m.conversationId)!.push(m);
    }

    const [allUsers, allListings] = await Promise.all([
      prisma.user.findMany({
        select: { id: true, name: true, phone: true, city: true, kebele: true },
      }),
      prisma.listing.findMany({
        select: { id: true, title: true, price: true, city: true, kebele: true, imageUrls: true, userId: true },
      }),
    ]);

    const reconstructedConvs: ApiConversation[] = [];

    for (const [convId, msgs] of convMap.entries()) {
      const parts = convId.split("_");
      const listingId = parts[1];
      const buyerIdFromId = parts[2];

      const otherMsg = msgs.find((m) => m.senderId !== userId);
      const otherId = otherMsg ? otherMsg.senderId : msgs[0].receiverId || buyerIdFromId;
      const otherUser = allUsers.find((u) => u.id === otherId);
      const listing = allListings.find((l) => l.id === listingId);
      const isSeller = listing ? listing.userId === userId : false;

      let parsedImages: string[] = [];
      if (listing?.imageUrls) {
        try {
          parsedImages = JSON.parse(listing.imageUrls);
        } catch {
          parsedImages = [listing.imageUrls];
        }
      }

      const formattedMsgs: ApiMessage[] = msgs.map((m) => ({
        id: m.id,
        conversationId: m.conversationId,
        senderId: m.senderId,
        senderName: m.senderName,
        receiverId: m.receiverId || undefined,
        text: m.text,
        imageUrl: m.imageUrl || undefined,
        isRead: m.isRead,
        time: new Date(m.createdAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
        createdAt: new Date(m.createdAt).getTime(),
      }));

      reconstructedConvs.push({
        id: convId,
        buyerId: isSeller ? otherId : userId,
        sellerId: isSeller ? userId : listing?.userId || otherId,
        participantName: otherUser ? otherUser.name : otherMsg ? otherMsg.senderName : "Trader",
        participantRole: isSeller ? "buyer" : "seller",
        participantKebele:
          otherUser?.kebele || otherUser?.city || listing?.kebele || listing?.city || "Ethiopia",
        participantPhone: otherUser?.phone || "",
        itemTitle: listing ? listing.title : "Product Exchange",
        itemPrice: listing ? listing.price : undefined,
        itemImage: parsedImages[0] || "",
        listingId: listing?.id || listingId,
        quickReplies: [
          "Is this item still available?",
          "Can we meet at a safe landmark in town?",
          "Are you open to a device swap with cash difference?",
        ],
        messages: formattedMsgs,
        updatedAt: formattedMsgs[formattedMsgs.length - 1]?.createdAt || Date.now(),
      });
    }

    reconstructedConvs.sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0));

    return NextResponse.json({
      success: true,
      conversations: reconstructedConvs,
      unreadSendersCount,
    });
  } catch (error) {
    return NextResponse.json(
      { success: false, error: "Failed to fetch messages" },
      { status: 500 }
    );
  }
}

export async function POST(req: Request) {
  try {
    const { user, errorResponse } = await requireSessionUser();
    if (errorResponse || !user) return errorResponse!;

    const body = await req.json();
    const { conversationId, text, imageUrl, receiverId } = body;

    const messageText = (text || "").trim();
    if (!conversationId || (!messageText && !imageUrl)) {
      return NextResponse.json(
        { success: false, error: "conversationId and either text or imageUrl are required" },
        { status: 400 }
      );
    }

    const createdDbMsg = await prisma.chatMessage.create({
      data: {
        conversationId,
        senderId: user.id,
        senderName: user.name,
        receiverId: receiverId || null,
        text: messageText || (imageUrl ? "Attached payment screenshot" : ""),
        imageUrl: imageUrl || null,
      },
    });

    const newMsg: ApiMessage = {
      id: createdDbMsg.id,
      conversationId,
      senderId: createdDbMsg.senderId,
      senderName: createdDbMsg.senderName,
      receiverId: createdDbMsg.receiverId || undefined,
      text: createdDbMsg.text,
      imageUrl: createdDbMsg.imageUrl || undefined,
      time: new Date(createdDbMsg.createdAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
      createdAt: new Date(createdDbMsg.createdAt).getTime(),
    };

    return NextResponse.json({
      success: true,
      message: newMsg,
    });
  } catch (error) {
    return NextResponse.json(
      { success: false, error: "Failed to process message" },
      { status: 500 }
    );
  }
}

export async function PATCH(req: Request) {
  try {
    const { user, errorResponse } = await requireSessionUser();
    if (errorResponse || !user) return errorResponse!;

    const body = await req.json();
    const { conversationId } = body;

    if (conversationId) {
      await prisma.chatMessage.updateMany({
        where: {
          conversationId,
          receiverId: user.id,
          isRead: false,
        },
        data: { isRead: true },
      });
    }

    const unreadMsgs = await prisma.chatMessage.findMany({
      where: {
        receiverId: user.id,
        isRead: false,
      },
      select: { senderId: true },
    });

    return NextResponse.json({
      success: true,
      unreadSendersCount: new Set(unreadMsgs.map((m) => m.senderId)).size,
    });
  } catch (error) {
    return NextResponse.json(
      { success: false, error: "Failed to update read status" },
      { status: 500 }
    );
  }
}
