\set ON_ERROR_STOP on

BEGIN;

DO $$
DECLARE
    actual_constraint TEXT;
BEGIN

    -- Safety guard

    IF current_database() <> 'live_polling_test_db' THEN
        RAISE EXCEPTION 'Unsafe database: tests aborted';
    END IF;


    -- PK-01: Verify all seven primary keys

    IF (
        SELECT COUNT(*)
        FROM information_schema.table_constraints
        WHERE constraint_type = 'PRIMARY KEY'
        AND (
            (table_schema = 'auth'
                AND table_name = 'users')
            OR
            (table_schema = 'session'
                AND table_name IN (
                    'sessions',
                    'polls',
                    'options',
                    'session_participants'
                ))
            OR
            (table_schema = 'response'
                AND table_name IN (
                    'responses',
                    'response_options'
                ))
        )
    ) <> 7 THEN
        RAISE EXCEPTION 'PK-01 FAIL: Missing primary key';
    END IF;

    RAISE NOTICE 'PK-01 PASS: Seven primary keys exist';


    -- PK-02: Duplicate user primary key

    BEGIN

        INSERT INTO auth.users (
            id,
            name,
            email,
            password_hash,
            role
        )
        VALUES (
            '00000000-0000-4000-8000-000000000001',
            'Duplicate ID Test',
            'pk-test@example.com',
            'test-only-hash',
            'PARTICIPANT'
        );

        RAISE EXCEPTION
            'PK-02 FAIL: Duplicate primary key accepted';

    EXCEPTION
        WHEN unique_violation THEN

            GET STACKED DIAGNOSTICS
                actual_constraint = CONSTRAINT_NAME;

            IF NOT EXISTS (
                SELECT 1
                FROM pg_constraint
                WHERE conname = actual_constraint
                AND contype = 'p'
                AND conrelid = 'auth.users'::regclass
            ) THEN
                RAISE EXCEPTION
                    'PK-02 FAIL: Wrong constraint triggered';
            END IF;

            RAISE NOTICE
                'PK-02 PASS: Duplicate primary key rejected';
    END;


    -- PK-03: NULL primary key

    BEGIN

        INSERT INTO auth.users (
            id,
            name,
            email,
            password_hash,
            role
        )
        VALUES (
            NULL,
            'Null ID Test',
            'null-pk-test@example.com',
            'test-only-hash',
            'PARTICIPANT'
        );

        RAISE EXCEPTION
            'PK-03 FAIL: NULL primary key accepted';

    EXCEPTION
        WHEN not_null_violation THEN
            RAISE NOTICE
                'PK-03 PASS: NULL primary key rejected';
    END;


    -- PK-04: Composite primary key

    BEGIN

        INSERT INTO response.response_options (
            response_id,
            option_id
        )
        VALUES (
            '00000005-0000-4000-8000-000000000001',
            '00000003-0000-4000-8000-000000000001'
        );

        RAISE EXCEPTION
            'PK-04 FAIL: Duplicate composite key accepted';

    EXCEPTION
        WHEN unique_violation THEN

            GET STACKED DIAGNOSTICS
                actual_constraint = CONSTRAINT_NAME;

            IF NOT EXISTS (
                SELECT 1
                FROM pg_constraint
                WHERE conname = actual_constraint
                AND contype = 'p'
                AND conrelid =
                    'response.response_options'::regclass
            ) THEN
                RAISE EXCEPTION
                    'PK-04 FAIL: Wrong constraint triggered';
            END IF;

            RAISE NOTICE
                'PK-04 PASS: Duplicate composite key rejected';
    END;


    -- PK-05: Valid unique primary key

    INSERT INTO auth.users (
        id,
        name,
        email,
        password_hash,
        role
    )
    VALUES (
        '99999999-0000-4000-8000-000000000001',
        'Valid PK Test',
        'valid-pk-test@example.com',
        'test-only-hash',
        'PARTICIPANT'
    );

    IF NOT EXISTS (
        SELECT 1
        FROM auth.users
        WHERE id =
            '99999999-0000-4000-8000-000000000001'
    ) THEN
        RAISE EXCEPTION
            'PK-05 FAIL: Valid insertion missing';
    END IF;

    RAISE NOTICE 'PK-05 PASS: Valid primary key accepted';

END $$;

ROLLBACK;

SELECT 'All five primary key tests passed' AS result;