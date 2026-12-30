-- 0018: Edit your own message for 15 minutes after sending it. Run after 0017.

ALTER TABLE public.messages ADD COLUMN IF NOT EXISTS edited_at TIMESTAMPTZ;

-- Messages still can't be changed straight from the app; this only changes the words of your own.
CREATE OR REPLACE FUNCTION public.edit_my_message(p_message_id UUID, p_body TEXT)
RETURNS TIMESTAMPTZ
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_body TEXT := trim(COALESCE(p_body, ''));
  v_chat UUID;
BEGIN
  IF length(v_body) NOT BETWEEN 1 AND 1500 THEN
    RAISE EXCEPTION 'Write between 1 and 1,500 letters.';
  END IF;

  UPDATE public.messages m
  SET body = v_body, edited_at = now()
  WHERE m.id = p_message_id
    AND m.sender_id = auth.uid()
    AND NOT m.is_note
    AND trim(COALESCE(m.body, '')) <> ''
    AND m.attachment_type IS DISTINCT FROM 'AUDIO'
    AND m.created_at > now() - INTERVAL '15 minutes'
    AND public.is_conversation_participant(m.conversation_id)
  RETURNING m.conversation_id INTO v_chat;
  IF v_chat IS NULL THEN
    RAISE EXCEPTION 'You can edit your own messages for 15 minutes after sending.';
  END IF;

  -- The inbox line follows when this is the newest message.
  UPDATE public.conversations c
  SET last_message_preview = LEFT(v_body, 140)
  WHERE c.id = v_chat
    AND p_message_id = (SELECT m.id FROM public.messages m WHERE m.conversation_id = v_chat ORDER BY m.created_at DESC LIMIT 1);
  RETURN now();
END;
$$;
REVOKE ALL ON FUNCTION public.edit_my_message(UUID, TEXT) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.edit_my_message(UUID, TEXT) TO authenticated;
