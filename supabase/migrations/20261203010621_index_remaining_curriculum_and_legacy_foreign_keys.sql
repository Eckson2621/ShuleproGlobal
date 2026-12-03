-- Cover the remaining unindexed foreign keys in ShulePro's public academic schema
-- and the legacy AMWEMARI schema that still exists in this Supabase project.
create index if not exists idx_amwemari_customer_payments_received_by_fk on amwemari.customer_payments (received_by);
create index if not exists idx_amwemari_customer_payments_store_sale_fk on amwemari.customer_payments (store_id, sale_id);
create index if not exists idx_amwemari_expenses_created_by_fk on amwemari.expenses (created_by);
create index if not exists idx_amwemari_sale_items_store_product_fk on amwemari.sale_items (store_id, product_id);
create index if not exists idx_amwemari_sales_created_by_fk on amwemari.sales (created_by);
create index if not exists idx_amwemari_sales_store_customer_fk on amwemari.sales (store_id, customer_id);
create index if not exists idx_amwemari_stock_movements_created_by_fk on amwemari.stock_movements (created_by);
create index if not exists idx_amwemari_stock_movements_store_reference_sale_fk on amwemari.stock_movements (store_id, reference_sale_id);
create index if not exists idx_amwemari_stores_created_by_fk on amwemari.stores (created_by);

create index if not exists idx_classes_school_curriculum_fk on public.classes (school_curriculum_id, school_id);
create index if not exists idx_result_cycles_school_curriculum_fk on public.result_cycles (school_curriculum_id, school_id);
create index if not exists idx_result_submissions_school_curriculum_fk on public.result_submissions (school_curriculum_id, school_id);
create index if not exists idx_results_school_curriculum_fk on public.results (school_curriculum_id, school_id);
create index if not exists idx_school_assessment_schemes_school_curriculum_fk on public.school_assessment_schemes (school_curriculum_id, school_id);
create index if not exists idx_school_class_curriculum_subjects_subject_school_fk on public.school_class_school_curriculum_subjects (school_curriculum_subject_id, school_id);
create index if not exists idx_school_class_curriculum_subjects_subject_fk on public.school_class_school_curriculum_subjects (school_curriculum_subject_id);
create index if not exists idx_school_curricula_created_by_fk on public.school_curricula (created_by);
create index if not exists idx_school_curricula_source_curriculum_fk on public.school_curricula (source_curriculum_id);
create index if not exists idx_school_curriculum_subjects_curriculum_fk on public.school_curriculum_subjects (school_curriculum_id, school_id);
create index if not exists idx_school_curriculum_terms_curriculum_fk on public.school_curriculum_terms (school_curriculum_id, school_id);
create index if not exists idx_school_curriculum_terms_school_fk on public.school_curriculum_terms (school_id);
