-- Merge the admin and school support-message INSERT policies.
-- The OR branches preserve each sender's original authorization predicate.
DROP POLICY IF EXISTS "support_messages_admin_insert" ON public.support_messages;
DROP POLICY IF EXISTS "support_messages_school_insert" ON public.support_messages;
CREATE POLICY "support_messages_author_insert" ON public.support_messages
FOR INSERT TO authenticated
WITH CHECK (
  author_id = (SELECT auth.uid())
  AND (
    (sender_type = 'admin' AND private.is_super_admin())
    OR
    (sender_type = 'school' AND EXISTS (
      SELECT 1 FROM public.support_threads t
      WHERE t.id = support_messages.thread_id
        AND t.created_by = (SELECT auth.uid())
        AND private.is_school_member(t.school_id)
    ))
  )
);
