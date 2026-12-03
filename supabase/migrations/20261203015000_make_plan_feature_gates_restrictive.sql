-- Plan feature checks must restrict access, not grant access.
-- PostgreSQL combines permissive policies with OR; these restrictive policies
-- require both the plan feature and an existing role/tenant permission.
-- private.school_has_feature() already returns true for platform Super Admins.
DROP POLICY IF EXISTS "plan_feature_gate_fees" ON public.fees;
CREATE POLICY "plan_feature_gate_fees" ON public.fees
  AS RESTRICTIVE FOR ALL TO authenticated
  USING (private.school_has_feature(fees.school_id, 'student_fees'))
  WITH CHECK (private.school_has_feature(fees.school_id, 'student_fees'));

DROP POLICY IF EXISTS "plan_feature_gate_school_module_records" ON public.school_module_records;
CREATE POLICY "plan_feature_gate_school_module_records" ON public.school_module_records
  AS RESTRICTIVE FOR ALL TO authenticated
  USING (private.school_has_feature(school_module_records.school_id, school_module_records.module_key))
  WITH CHECK (private.school_has_feature(school_module_records.school_id, school_module_records.module_key));

DROP POLICY IF EXISTS "plan_feature_gate_student_fee_payments" ON public.student_fee_payments;
CREATE POLICY "plan_feature_gate_student_fee_payments" ON public.student_fee_payments
  AS RESTRICTIVE FOR ALL TO authenticated
  USING (private.school_has_feature(student_fee_payments.school_id, 'student_fees'))
  WITH CHECK (private.school_has_feature(student_fee_payments.school_id, 'student_fees'));

DROP POLICY IF EXISTS "plan_feature_gate_timetable" ON public.timetable;
CREATE POLICY "plan_feature_gate_timetable" ON public.timetable
  AS RESTRICTIVE FOR ALL TO authenticated
  USING (private.school_has_feature(timetable.school_id, 'timetable'))
  WITH CHECK (private.school_has_feature(timetable.school_id, 'timetable'));
