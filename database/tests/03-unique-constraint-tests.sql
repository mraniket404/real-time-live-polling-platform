\set ON_ERROR_STOP on

BEGIN;

DO $$
DECLARE
    actual_constraint TEXT;
    test_case RECORD;
    affected_rows INTEGER;

BEGIN

    -- Safety guard

    IF current_database() <> 'live_polling_test_db' THEN
        RAISE EXCEPTION 'Unsafe database: tests aborted';
    END IF;


    -- UQ-01: Verify five unique constraints

    IF (
        SELECT COUNT(*)
        FROM pg_constraint
        WHERE contype = 'u'
        AND conrelid IN (
            'auth.users'::regclass,
            'session.sessions'::regclass,
            'session.session_participants'::regclass,
            'response.responses'::regclass
        )
    ) <> 5 THEN
        RAISE EXCEPTION
            'UQ-01 FAIL: Incorrect unique constraint count';
    END IF;

    RAISE NOTICE
        'UQ-01 PASS: Five unique constraints exist';


    -- UQ-02 to UQ-06: Duplicate value tests

    FOR test_case IN
        SELECT *
        FROM (
            VALUES
                (
                    'UQ-02',
                    'auth.users',
                    'email',
                    $query$
                        UPDATE auth.users
                        SET email = 'admin@example.com'
                        WHERE email = 'host1@example.com'
                    $query$
                ),
                (
                    'UQ-03',
                    'session.sessions',
                    'join_code',
                    $query$
                        UPDATE session.sessions
                        SET join_code = 'JS2026'
                        WHERE join_code = 'FS2026'
                    $query$
                ),
                (
                    'UQ-04',
                    'session.session_participants',
                    'participant_id,session_id',
                    $query$
                        UPDATE session.session_participants
                        SET participant_id =
                            '00000000-0000-4000-8000-000000000004'
                        WHERE id =
                            '00000004-0000-4000-8000-000000000002'
                    $query$
                ),
                (
                    'UQ-05',
                    'response.responses',
                    'event_id',
                    $query$
                        UPDATE response.responses
                        SET event_id =
                            '00000006-0000-4000-8000-000000000001'
                        WHERE id =
                            '00000005-0000-4000-8000-000000000002'
                    $query$
                ),
                (
                    'UQ-06',
                    'response.responses',
                    'participant_id,poll_id',
                    $query$
                        UPDATE response.responses
                        SET participant_id =
                            '00000000-0000-4000-8000-000000000004'
                        WHERE id =
                            '00000005-0000-4000-8000-000000000002'
                    $query$
                )
        ) AS cases (
            test_id,
            table_name,
            expected_columns,
            sql_statement
        )
    LOOP

        BEGIN

            EXECUTE test_case.sql_statement;

            GET DIAGNOSTICS affected_rows = ROW_COUNT;

            IF affected_rows = 0 THEN
                RAISE EXCEPTION
                    '% FAIL: Seed fixture missing',
                    test_case.test_id;
            END IF;

            RAISE EXCEPTION
                '% FAIL: Duplicate value accepted',
                test_case.test_id;

        EXCEPTION
            WHEN unique_violation THEN

                GET STACKED DIAGNOSTICS
                    actual_constraint = CONSTRAINT_NAME;

                IF NOT EXISTS (
                    SELECT 1
                    FROM pg_constraint c
                    JOIN pg_attribute a
                        ON a.attrelid = c.conrelid
                        AND a.attnum = ANY(c.conkey)
                    WHERE c.conname = actual_constraint
                    AND c.contype = 'u'
                    AND c.conrelid =
                        test_case.table_name::regclass
                    GROUP BY c.oid
                    HAVING string_agg(
                        a.attname::text,
                        ',' ORDER BY a.attname::text
                    ) = test_case.expected_columns
                ) THEN
                    RAISE EXCEPTION
                        '% FAIL: Wrong constraint triggered: %',
                        test_case.test_id,
                        actual_constraint;
                END IF;

                RAISE NOTICE
                    '% PASS: Duplicate rejected by %',
                    test_case.test_id,
                    actual_constraint;

        END;

    END LOOP;


    -- UQ-07: Same participant can answer different polls

    INSERT INTO response.responses (
        id,
        event_id,
        poll_id,
        participant_id,
        score,
        submitted_at
    )
    SELECT
        '99999999-0000-4000-8000-000000000007',
        '99999999-0000-4000-8000-000000000008',
        p.id,
        '00000000-0000-4000-8000-000000000004',
        0,
        CURRENT_TIMESTAMP
    FROM session.polls p
    WHERE p.id =
        '00000002-0000-4000-8000-000000000002';

    GET DIAGNOSTICS affected_rows = ROW_COUNT;

    IF affected_rows <> 1 THEN
        RAISE EXCEPTION
            'UQ-07 FAIL: Valid unique combination missing';
    END IF;

    RAISE NOTICE
        'UQ-07 PASS: Different poll combination accepted';

END $$;

ROLLBACK;

SELECT 'All seven unique constraint tests passed' AS result;