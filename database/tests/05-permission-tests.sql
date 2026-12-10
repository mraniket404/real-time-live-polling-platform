\set ON_ERROR_STOP on

BEGIN;

DO $$
DECLARE
    test_case RECORD;
    service_role TEXT;

BEGIN

    -- Safety guard

    IF current_database() <> 'live_polling_test_db' THEN
        RAISE EXCEPTION 'Unsafe database: tests aborted';
    END IF;


    -- SEC-01: Verify restricted service roles

    IF (
        SELECT COUNT(*)
        FROM pg_roles
        WHERE rolname IN (
            'auth_user',
            'session_service_user',
            'response_user'
        )
        AND rolcanlogin = true
        AND rolsuper = false
        AND rolcreatedb = false
        AND rolcreaterole = false
        AND rolbypassrls = false
    ) <> 3 THEN
        RAISE EXCEPTION
            'SEC-01 FAIL: Incorrect role privileges';
    END IF;

    RAISE NOTICE
        'SEC-01 PASS: Restricted service roles';


    -- SEC-02: Verify schema creation permissions

    FOR test_case IN
        SELECT *
        FROM (
            VALUES
                ('auth_user', 'auth', true),
                ('auth_user', 'session', false),
                ('auth_user', 'response', false),

                ('session_service_user', 'auth', false),
                ('session_service_user', 'session', true),
                ('session_service_user', 'response', false),

                ('response_user', 'auth', false),
                ('response_user', 'session', false),
                ('response_user', 'response', true)
        ) AS cases (
            role_name,
            schema_name,
            expected_permission
        )
    LOOP

        IF has_schema_privilege(
            test_case.role_name,
            test_case.schema_name,
            'CREATE'
        ) IS DISTINCT FROM
            test_case.expected_permission
        THEN
            RAISE EXCEPTION
                'SEC-02 FAIL: Role % schema %',
                test_case.role_name,
                test_case.schema_name;
        END IF;

    END LOOP;

    RAISE NOTICE
        'SEC-02 PASS: Schema creation permissions';


    -- SEC-03: Public schema protection

    FOREACH service_role IN ARRAY ARRAY[
        'auth_user',
        'session_service_user',
        'response_user'
    ]
    LOOP

        IF has_schema_privilege(
            service_role,
            'public',
            'CREATE'
        ) THEN
            RAISE EXCEPTION
                'SEC-03 FAIL: Public schema writable by %',
                service_role;
        END IF;

    END LOOP;

    RAISE NOTICE
        'SEC-03 PASS: Public schema protected';


    -- SEC-04: Auth Service can read password hashes

    IF NOT has_column_privilege(
        'auth_user',
        'auth.users',
        'password_hash',
        'SELECT'
    ) THEN
        RAISE EXCEPTION
            'SEC-04 FAIL: Auth password access missing';
    END IF;

    RAISE NOTICE
        'SEC-04 PASS: Auth password access';


    -- SEC-05: Session cannot read password hashes

    IF has_column_privilege(
        'session_service_user',
        'auth.users',
        'password_hash',
        'SELECT'
    ) THEN
        RAISE EXCEPTION
            'SEC-05 FAIL: Session password access';
    END IF;

    RAISE NOTICE
        'SEC-05 PASS: Session password access denied';


    -- SEC-06: Response cannot read password hashes

    IF has_column_privilege(
        'response_user',
        'auth.users',
        'password_hash',
        'SELECT'
    ) THEN
        RAISE EXCEPTION
            'SEC-06 FAIL: Response password access';
    END IF;

    RAISE NOTICE
        'SEC-06 PASS: Response password access denied';


    -- SEC-07: Cross-schema REFERENCES permissions

    IF NOT has_column_privilege(
        'session_service_user',
        'auth.users',
        'id',
        'REFERENCES'
    )
    OR NOT has_column_privilege(
        'response_user',
        'auth.users',
        'id',
        'REFERENCES'
    )
    OR NOT has_column_privilege(
        'response_user',
        'session.polls',
        'id',
        'REFERENCES'
    )
    OR NOT has_column_privilege(
        'response_user',
        'session.options',
        'id',
        'REFERENCES'
    ) THEN
        RAISE EXCEPTION
            'SEC-07 FAIL: Missing REFERENCES permissions';
    END IF;

    RAISE NOTICE
        'SEC-07 PASS: Required REFERENCES permissions';


    -- SEC-08: Limited poll read permissions

    IF NOT has_column_privilege(
        'response_user',
        'session.polls',
        'id',
        'SELECT'
    )
    OR NOT has_column_privilege(
        'response_user',
        'session.polls',
        'opened_at',
        'SELECT'
    )
    OR NOT has_column_privilege(
        'response_user',
        'session.polls',
        'closed_at',
        'SELECT'
    )
    OR has_column_privilege(
        'response_user',
        'session.polls',
        'question',
        'SELECT'
    ) THEN
        RAISE EXCEPTION
            'SEC-08 FAIL: Incorrect poll read access';
    END IF;

    RAISE NOTICE
        'SEC-08 PASS: Limited poll read permissions';


    -- SEC-09: Cross-service write permissions

    FOR test_case IN
        SELECT *
        FROM (
            VALUES
                ('auth_user', 'session.sessions'),
                ('auth_user', 'response.responses'),
                ('session_service_user', 'auth.users'),
                ('session_service_user', 'response.responses'),
                ('response_user', 'auth.users'),
                ('response_user', 'session.polls')
        ) AS cases (
            role_name,
            table_name
        )
    LOOP

        IF has_any_column_privilege(
            test_case.role_name,
            test_case.table_name,
            'INSERT'
        )
        OR has_any_column_privilege(
            test_case.role_name,
            test_case.table_name,
            'UPDATE'
        )
        OR has_table_privilege(
            test_case.role_name,
            test_case.table_name,
            'DELETE'
        )
        OR has_table_privilege(
            test_case.role_name,
            test_case.table_name,
            'TRUNCATE'
        ) THEN
            RAISE EXCEPTION
                'SEC-09 FAIL: Unauthorized write access';
        END IF;

    END LOOP;

    RAISE NOTICE
        'SEC-09 PASS: Cross-service writes denied';


    -- SEC-10: Actual unauthorized SQL execution

    FOR test_case IN
        SELECT *
        FROM (
            VALUES
                (
                    'session_service_user',
                    'SELECT password_hash FROM auth.users LIMIT 1'
                ),
                (
                    'response_user',
                    'SELECT password_hash FROM auth.users LIMIT 1'
                ),
                (
                    'response_user',
                    'UPDATE session.polls SET points = 0'
                ),
                (
                    'auth_user',
                    'SELECT id FROM response.responses LIMIT 1'
                ),
                (
                    'session_service_user',
                    'CREATE TABLE auth.unauthorized_test (id INT)'
                ),
                (
                    'response_user',
                    'SELECT question FROM session.polls LIMIT 1'
                )
        ) AS cases (
            role_name,
            sql_statement
        )
    LOOP

        BEGIN

            EXECUTE format(
                'SET LOCAL ROLE %I',
                test_case.role_name
            );

            EXECUTE test_case.sql_statement;

            RAISE EXCEPTION
                'SEC-10 FAIL: Unauthorized operation accepted';

        EXCEPTION
            WHEN insufficient_privilege THEN

                RESET ROLE;

                RAISE NOTICE
                    'SEC-10 PASS: Unauthorized operation denied for %',
                    test_case.role_name;

        END;

    END LOOP;


    -- SEC-11: Actual authorized SQL execution

    SET LOCAL ROLE auth_user;

    PERFORM id FROM auth.users LIMIT 1;

    RESET ROLE;


    SET LOCAL ROLE session_service_user;

    PERFORM id FROM session.sessions LIMIT 1;

    RESET ROLE;


    SET LOCAL ROLE response_user;

    PERFORM id FROM response.responses LIMIT 1;

    PERFORM id, opened_at, closed_at
    FROM session.polls
    LIMIT 1;

    RESET ROLE;

    RAISE NOTICE
        'SEC-11 PASS: Authorized reads successful';

END $$;

ROLLBACK;

SELECT 'All 11 security test groups passed' AS result;