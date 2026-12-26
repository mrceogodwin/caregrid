-- Caregrid platform facility directory
-- Returns facility administration metadata only, never patient or clinical records.
BEGIN;
CREATE OR REPLACE FUNCTION app_private.platform_list_facilities(p_user_id text, p_email text)
RETURNS TABLE (
  facility_id uuid, organization_id uuid, facility_name text, facility_code text,
  facility_type text, facility_status text, timezone text, created_at timestamptz
)
LANGUAGE sql STABLE SECURITY DEFINER
SET search_path = pg_catalog, public, app_private
AS $function$
  SELECT f.id, f.organization_id, f.name, f.code, f.facility_type, f.status, f.timezone, f.created_at
  FROM public.facilities f
  WHERE app_private.platform_is_super_admin(p_user_id, p_email)
  ORDER BY f.created_at DESC, f.name ASC;
$function$;
REVOKE ALL ON FUNCTION app_private.platform_list_facilities(text, text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION app_private.platform_list_facilities(text, text) TO caregrid_app;
COMMIT;
