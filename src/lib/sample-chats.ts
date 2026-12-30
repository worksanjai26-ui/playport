import { attachmentPreview } from "@/lib/voice";
import type { ChatMessage, ConversationSummary, SocialUserProfile } from "@/types";

/**
 * Longer sample chats, so the inbox and a busy chat can be seen as they'd really look.
 * Used only with the other sample data, when the database isn't set up.
 */

/** [day and time in India, who sent it, text, optional photo or voice message] */
type Line = [at: string, from: "me" | "them", body: string, media?: string | { voice: string; seconds: number; bars: string }];

function thread(id: string, senderId: string, senderName: string, lines: Line[], unread = 0): ChatMessage[] {
  return lines.map(([at, from, body, media], i) => ({
    id: `${id}-m${i + 1}`,
    conversation_id: id,
    sender_id: from === "me" ? "self" : senderId,
    sender_name: from === "me" ? "You" : senderName,
    body,
    ...(typeof media === "string"
      ? { attachment_url: media, attachment_type: "IMAGE" as const }
      : media
        ? { attachment_url: media.voice, attachment_type: "AUDIO" as const, voice_seconds: media.seconds, voice_bars: media.bars }
        : {}),
    is_read: from === "me" || i < lines.length - unread,
    created_at: new Date(`2026-12-${at.replace(" ", "T")}:00+05:30`).toISOString(),
  }));
}

/** A chat whose preview, time and unread count come from its own messages. */
function chat(
  base: Omit<ConversationSummary, "messages" | "last_message_preview" | "last_message_at" | "unread_count">,
  lines: Line[],
  unread = 0
): ConversationSummary {
  const messages = thread(base.id, base.participant_id ?? `desk-${base.id}`, base.title, lines, unread);
  const last = messages[messages.length - 1];
  return {
    ...base,
    unread_count: unread,
    last_message_preview: last.body || attachmentPreview(last.attachment_type),
    last_message_at: last.created_at,
    messages,
  };
}

/** Everything said before the last few messages in the sample chats. */
export const EARLIER_MESSAGES: Record<string, ChatMessage[]> = {
  "conv-dm-1": thread("conv-dm-1", "user-arjun", "Arjun Karthik", [
    ["15 18:02", "them", "Bro are you free this week? We're two short for Friday"],
    ["15 18:05", "me", "Which turf?"],
    ["15 18:05", "them", "Marina Kickoff, Velachery"],
    ["15 18:06", "them", "The new grass is really good"],
    ["15 18:11", "me", "I'm in. What time?"],
    ["15 18:12", "them", "8 to 9:30 PM. 7-a-side"],
    ["15 18:14", "me", "Okay. How much each?"],
    ["15 18:15", "them", "₹120 if all 14 show up"],
    ["15 18:15", "them", "Pay after the game, no rush 😄"],
    ["16 21:40", "me", "Karthik from my office also wants to play. He's a decent defender"],
    ["16 21:42", "them", "Bring him! That makes 13"],
    ["16 21:43", "me", "I'll ask Vikram too"],
    ["16 21:50", "them", "Vikram plays football? I thought he only swims 😂"],
    ["16 21:52", "me", "He runs for 90 minutes without stopping. We need that"],
    ["16 21:53", "them", "Fair point"],
    ["17 08:20", "them", "Look at the pitch last night", "/images/athletes/turf-night.jpg"],
    ["17 08:34", "me", "Wow, the floodlights look much better now"],
    ["17 08:35", "me", "Do we need studs or are turf shoes fine?"],
    ["17 08:41", "them", "Turf shoes are best. Metal studs aren't allowed, so please tell Karthik also. Last time one player had to sit out the full game because of that."],
    ["17 08:42", "me", "Done, told him 👍"],
    ["17 22:10", "them", "Teams are ready. You're on the right wing"],
    ["17 22:12", "me", "Finally! Not goalkeeper this time"],
  ]),
  "conv-arena-1": thread("conv-arena-1", "arena-marina", "Marina Kickoff Desk", [
    ["17 19:05", "me", "Hi, is Turf 1 free tomorrow at 8 PM?"],
    ["17 19:09", "them", "Hello! Yes, 8 PM to 9 PM is open on Turf 1."],
    ["17 19:10", "me", "Can we take it till 9:30?"],
    ["17 19:14", "them", "Sorry, there's another booking at 9. You can have 7:30 to 9 instead."],
    ["17 19:16", "me", "8 to 9 is fine. Booking now."],
    ["17 19:21", "them", "We've got your booking PP-CH-9042. See you tomorrow!"],
  ]),
  "conv-dm-2": thread("conv-dm-2", "user-meera", "Meera Subramanian", [
    ["16 07:15", "them", "Good morning! Doubles on Thursday?"],
    ["16 07:31", "me", "Yes! Who's the fourth?"],
    ["16 07:33", "them", "My sister. She's better than all of us, be careful"],
    ["16 07:34", "me", "😅 Then she's on my team"],
    ["17 19:48", "them", "Court 2 is confirmed, 6 to 7 PM"],
    ["17 19:50", "me", "Perfect. I'll bring the shuttles"],
    ["17 19:55", "them", "", { voice: "/audio/sample-meera.mp3", seconds: 5, bars: "621154773675211397766473" }],
  ]),
  "conv-dm-3": thread("conv-dm-3", "user-rohan", "Rohan Dev", [
    ["16 20:02", "them", "Rig 4 and 5 are ours tonight"],
    ["16 20:04", "me", "On my way, 10 minutes"],
    ["16 22:58", "me", "That last round was crazy"],
    ["16 23:01", "them", "", { voice: "/audio/sample-rohan.mp3", seconds: 4, bars: "731158384464211112769495" }],
  ]),
};

export const MORE_CHATS: ConversationSummary[] = [
  chat(
    {
      id: "conv-dm-4", kind: "DIRECT", title: "Vikramaditya Nair", subtitle: "@vikram.laps • Adyar",
      avatar_url: "/images/athletes/swimmer-dive.jpg", participant_id: "user-vikram", participant_username: "vikram.laps", is_online: true,
    },
    [
      ["17 06:10", "them", "Pool opens at 6 tomorrow. Coming?"],
      ["17 06:25", "me", "6 AM is too early bro"],
      ["17 06:26", "them", "That's why the lanes are empty 😌"],
      ["18 17:55", "me", "Football on Friday 8 PM. We need you"],
      ["18 18:20", "them", "", { voice: "/audio/sample-vikram.mp3", seconds: 9, bars: "547831597355651186755146" }],
      ["18 18:21", "them", "Send me the location"],
      ["18 18:21", "them", "And what colour jersey?"],
    ],
    3
  ),
  chat(
    {
      id: "conv-dm-5", kind: "DIRECT", title: "Divya Raman", subtitle: "@divya.aces • Guindy",
      avatar_url: "/images/athletes/tennis-action.jpg", participant_id: "user-divya", participant_username: "divya.aces", is_online: true,
    },
    [
      ["18 16:02", "them", "Is Ace Academy good for beginners?"],
      ["18 16:10", "me", "Yes, the morning coach is very patient"],
      ["18 16:12", "them", "Great, I'll try the Saturday batch"],
      ["18 16:12", "them", "Can I borrow your old racket for one week?"],
    ],
    1
  ),
  chat(
    {
      id: "conv-dm-6", kind: "DIRECT", title: "Praveen Kumar", subtitle: "@praveen.lifts • T. Nagar",
      avatar_url: "/images/athletes/gym-strength.jpg", participant_id: "user-praveen", participant_username: "praveen.lifts", is_online: false,
    },
    [
      ["18 07:40", "them", "Leg day today. No excuses"],
      ["18 07:52", "me", "I have an excuse. Football tomorrow"],
      ["18 07:53", "them", "Fine, upper body then 💪"],
      ["18 07:55", "me", "See you at 7"],
    ]
  ),
  chat(
    {
      id: "conv-dm-7", kind: "DIRECT", title: "Nisha Balan", subtitle: "@nisha.runs • Besant Nagar",
      avatar_url: "/images/athletes/runner-sprint.jpg", participant_id: "user-nisha", participant_username: "nisha.runs", is_online: false,
    },
    [
      ["16 20:15", "them", "Beach run on Sunday, 5:30 AM. 8 of us so far"],
      ["16 20:30", "me", "How many km?"],
      ["16 20:31", "them", "Just 5. Breakfast after that 🥞"],
      ["16 20:33", "me", "Then I'm definitely coming"],
    ]
  ),
  chat(
    {
      id: "conv-dm-8", kind: "DIRECT", title: "Suresh Mani", subtitle: "@suresh.strikes • Nungambakkam",
      avatar_url: "/images/athletes/bowling-alley.jpg", participant_id: "user-suresh", participant_username: "suresh.strikes", is_online: false,
    },
    [
      ["15 22:05", "them", "Three strikes in a row today!"],
      ["15 22:06", "them", "", "/images/athletes/bowling-alley.jpg"],
      ["15 22:20", "me", "Very lucky 😂 Rematch next week"],
    ]
  ),
  chat(
    {
      id: "conv-arena-4", kind: "ARENA", title: "Adyar BlueWave Aquatics", subtitle: "Adyar • Front Desk",
      avatar_url: "/images/athletes/swimmer-dive.jpg", venue_slug: "adyar-bluewave-aquatics", booking_reference: "PP-CH-9077", booking_status: "CONFIRMED",
    },
    [
      ["18 10:12", "me", "Hi, do I need to bring my own swimming cap?"],
      ["18 10:20", "them", "Yes please, caps are compulsory. You can also buy one here for ₹150."],
      ["18 10:21", "them", "Please come 10 minutes early for the shower."],
    ],
    2
  ),
  chat(
    {
      id: "conv-arena-5", kind: "ARENA", title: "T. Nagar Ironworks Fitness Club", subtitle: "T. Nagar • Member Desk",
      avatar_url: "/images/athletes/gym-strength.jpg", venue_slug: "tnagar-ironworks-fitness-club", booking_reference: "PP-CH-8932", booking_status: "CONFIRMED",
    },
    [
      ["17 11:00", "me", "Is the gym open on Christmas?"],
      ["17 11:25", "them", "Yes, from 6 AM to 1 PM on 25 December."],
      ["17 11:26", "me", "Thank you!"],
    ]
  ),
];

/** Profiles for the new people above, so tapping their name opens a real page. */
export const MORE_PROFILES: SocialUserProfile[] = (
  [
    ["user-divya", "divya.aces", "Divya Raman", "tennis-action", "Learning tennis, one double fault at a time.", "Guindy", ["Tennis"], 148, 120],
    ["user-praveen", "praveen.lifts", "Praveen Kumar", "gym-strength", "Early mornings, heavy bars.", "T. Nagar", ["Gym & Fitness"], 389, 201],
    ["user-nisha", "nisha.runs", "Nisha Balan", "runner-sprint", "Beach runs every Sunday. Everyone is welcome.", "Besant Nagar", ["Swimming", "Gym & Fitness"], 604, 310],
    ["user-suresh", "suresh.strikes", "Suresh Mani", "bowling-alley", "Weekend bowler. Weekday spectator.", "Nungambakkam", ["Bowling"], 97, 133],
    ["user-kavya", "kavya.smash", "Kavya Srinivasan", "badminton-smash", "Mixed doubles on weekday evenings.", "Kilpauk", ["Badminton"], 0, 0],
    ["user-imran", "imran.keeper", "Imran Basha", "football-kick", "Goalkeeper. Yes, I'm free on Friday.", "Perambur", ["Football"], 0, 0],
    ["user-lakshmi", "lakshmi.swims", "Lakshmi Narayanan", "swimmer-dive", "Fifty laps before breakfast.", "Adyar", ["Swimming"], 0, 0],
    ["user-karthik", "karthik.box", "Karthik Raja", "turf-night", "Box cricket captain, tennis-ball specialist.", "Porur", ["Cricket"], 0, 0],
    ["user-anitha", "anitha.serves", "Anitha Joseph", "tennis-action", "Clay courts and long rallies.", "Nungambakkam", ["Tennis"], 0, 0],
    ["user-sanjana", "sanjana.lifts", "Sanjana Iyer", "gym-strength", "Powerlifting, slowly but surely.", "Anna Nagar", ["Gym & Fitness"], 0, 0],
    ["user-dinesh", "dinesh.lan", "Dinesh Kumar", "gaming-arena", "LAN nights and late dinners.", "OMR", ["Esports"], 0, 0],
    ["user-fathima", "fathima.runs", "Fathima Noor", "runner-sprint", "Training for the Chennai Marathon.", "Mylapore", ["Running"], 0, 0],
  ] as const
).map(([id, username, full_name, photo, bio, area, sports, followers, following]) => ({
  id,
  username,
  full_name,
  avatar_url: `/images/athletes/${photo}.jpg`,
  bio,
  location: `${area}, Chennai`,
  favorite_sports: [...sports],
  preferred_locations: [area],
  followers_count: followers,
  following_count: following,
  is_verified: false,
}));
