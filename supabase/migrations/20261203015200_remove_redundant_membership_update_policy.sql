-- This policy is a strict subset of memberships_owner_update_all_non_owner_roles
-- for both USING and WITH CHECK; removing it does not change effective access.
DROP POLICY IF EXISTS "memberships_owner_update_non_owner" ON public.school_memberships;
