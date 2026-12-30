-- 0017: Reply to a message, and delete your own message for everyone. Run after 0011.

ALTER TABLE public.messages
  ADD COLUMN IF NOT EXISTS reply_to UUID REFERENCES public.messages(id) ON DELETE SET NULL;
CREATE INDEX IF NOT EXISTS idx_messages_reply_to ON public.messages (reply_to) WHERE reply_to IS NOT NULL;

-- Messages still can't be changed or deleted straight from the app; this only removes your own.
CREATE OR REPLACE FUNCTION public.delete_my_message(p_message_id UUID)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_chat UUID;
BEGIN
  DELETE FROM public.messages m
  WHERE m.id = p_message_id AND m.sender_id = auth.uid() AND NOT m.is_note
  RETURNING m.conversation_id INTO v_chat;
  IF v_chat IS NULL THEN
    RAISE EXCEPTION 'You can only delete your own messages.';
  END IF;

  -- The inbox line shows the newest message that's left.
  UPDATE public.conversations c
  SET last_message_preview = COALESCE((
    SELECT LEFT(COALESCE(
      NULLIF(trim(m.body), ''),
      CASE m.attachment_type WHEN 'AUDIO' THEN 'Voice message' WHEN 'IMAGE' THEN 'Photo' WHEN 'VIDEO' THEN 'Video' ELSE 'Shared media' END
    ), 140)
    FROM public.messages m WHERE m.conversation_id = v_chat ORDER BY m.created_at DESC LIMIT 1
  ), 'No messages')
  WHERE c.id = v_chat;
END;
$$;
REVOKE ALL ON FUNCTION public.delete_my_message(UUID) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.delete_my_message(UUID) TO authenticated;
