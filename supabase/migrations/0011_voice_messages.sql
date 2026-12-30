-- 0011: Voice messages in chats. A message can carry a recording, with its
-- length and the heights of its sound bars (24 digits, 1 to 9).

ALTER TABLE public.messages DROP CONSTRAINT IF EXISTS messages_attachment_type_check;
ALTER TABLE public.messages
  ADD CONSTRAINT messages_attachment_type_check CHECK (attachment_type IN ('IMAGE', 'VIDEO', 'AUDIO'));
ALTER TABLE public.messages
  ADD COLUMN IF NOT EXISTS voice_seconds INTEGER CHECK (voice_seconds BETWEEN 1 AND 120),
  ADD COLUMN IF NOT EXISTS voice_bars TEXT CHECK (voice_bars ~ '^[1-9]{24}$');

-- As in 0004, but the inbox says what was sent when there's no text.
CREATE OR REPLACE FUNCTION public.on_message_inserted()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  UPDATE public.conversations c
  SET last_message_preview = LEFT(COALESCE(
        NULLIF(trim(NEW.body), ''),
        CASE NEW.attachment_type WHEN 'AUDIO' THEN 'Voice message' WHEN 'IMAGE' THEN 'Photo' WHEN 'VIDEO' THEN 'Video' ELSE 'Shared media' END
      ), 140),
      last_message_at = NEW.created_at
  WHERE c.id = NEW.conversation_id;

  UPDATE public.conversation_participants cp
  SET unread_count = cp.unread_count + 1
  WHERE cp.conversation_id = NEW.conversation_id AND cp.user_id <> NEW.sender_id;

  RETURN NEW;
END;
$$;

REVOKE ALL ON FUNCTION public.on_message_inserted() FROM PUBLIC, anon, authenticated;
