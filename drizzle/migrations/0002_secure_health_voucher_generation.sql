DO $$
DECLARE definition text;
BEGIN
 SELECT pg_get_functiondef('public.create_health_voucher(numeric,text,text,text,integer)'::regprocedure) INTO definition;
 definition := replace(definition,
 'v_code := ''MW-'' ||
    upper(substr(md5(random()::text || clock_timestamp()::text || v_user::text), 1, 4)) || ''-'' ||
    upper(substr(md5(clock_timestamp()::text || random()::text || v_id::text), 1, 4));',
 'v_code := ''MW-'' || upper(replace(gen_random_uuid()::text, ''-'', ''''));');
 IF definition LIKE '%md5(random()%' THEN RAISE EXCEPTION 'Voucher generation replacement failed'; END IF;
 EXECUTE definition;
END $$;