\set ON_ERROR_STOP on

BEGIN;

DO $$
DECLARE
    test_case RECORD;
    actual_constraint TEXT;
    affected_rows INTEGER;

BEGIN

    -- Safety guard

    IF current_database() <> 'live_polling_test_db' THEN
        RAISE EXCEPTION 'Unsafe database: tests aborted';
    END IF;


    -- CK-01: Verify all seven CHECK constraints

    IF (
        SELECT COUNT(*)
        FROM pg_constraint
        WHERE contype = 'c'
        AND conrelid IN (
            'session.polls'::regclass,
            'session.options'::regclass,
            'response.responses'::regclass
        )
    ) <> 7 THEN
        RAISE EXCEPTION
            'CK-01 FAIL: Incorrect check constraint count';
    END IF;

    RAISE NOTICE
        'CK-01 PASS: Seven check constraints exist';


    -- CK-02 to CK-11: Invalid values

    FOR test_case IN
        SELECT *
        FROM (
            VALUES

                (
                    'CK-02',
                    'Negative quiz points',
                    'session.polls',
                    $query$
                        UPDATE session.polls
                        SET points = -10
                        WHERE id =
                            '00000002-0000-4000-8000-000000000004'
                    $query$
                ),

                (
                    'CK-03',
                    'Invalid poll position',
                    'session.polls',
                    $query$
                        UPDATE session.polls
                        SET position = 0
                        WHERE id =
                            '00000002-0000-4000-8000-000000000001'
                    $query$
                ),

                (
                    'CK-04',
                    'Non-quiz poll with points',
                    'session.polls',
                    $query$
                        UPDATE session.polls
                        SET points = 10
                        WHERE id =
                            '00000002-0000-4000-8000-000000000001'
                    $query$
                ),

                (
                    'CK-05',
                    'Reversed rating range',
                    'session.polls',
                    $query$
                        UPDATE session.polls
                        SET rating_min = 5,
                            rating_max = 1
                        WHERE id =
                            '00000002-0000-4000-8000-000000000003'
                    $query$
                ),

                (
                    'CK-06',
                    'Equal rating boundaries',
                    'session.polls',
                    $query$
                        UPDATE session.polls
                        SET rating_min = 5,
                            rating_max = 5
                        WHERE id =
                            '00000002-0000-4000-8000-000000000003'
                    $query$
                ),

                (
                    'CK-07',
                    'Missing rating minimum',
                    'session.polls',
                    $query$
                        UPDATE session.polls
                        SET rating_min = NULL
                        WHERE id =
                            '00000002-0000-4000-8000-000000000003'
                    $query$
                ),

                (
                    'CK-08',
                    'Rating range on non-rating poll',
                    'session.polls',
                    $query$
                        UPDATE session.polls
                        SET rating_min = 1,
                            rating_max = 5
                        WHERE id =
                            '00000002-0000-4000-8000-000000000001'
                    $query$
                ),

                (
                    'CK-09',
                    'Invalid option position',
                    'session.options',
                    $query$
                        UPDATE session.options
                        SET position = 0
                        WHERE id =
                            '00000003-0000-4000-8000-000000000001'
                    $query$
                ),

                (
                    'CK-10',
                    'Negative response score',
                    'response.responses',
                    $query$
                        UPDATE response.responses
                        SET score = -5
                        WHERE id =
                            '00000005-0000-4000-8000-000000000001'
                    $query$
                ),

                (
                    'CK-11',
                    'Conflicting answer types',
                    'response.responses',
                    $query$
                        UPDATE response.responses
                        SET text_answer = 'Invalid answer',
                            rating_value = 5
                        WHERE id =
                            '00000005-0000-4000-8000-000000000001'
                    $query$
                )

        ) AS cases (
            test_id,
            description,
            table_name,
            sql_statement
        )
    LOOP

        BEGIN

            EXECUTE test_case.sql_statement;

            GET DIAGNOSTICS affected_rows = ROW_COUNT;

            IF affected_rows <> 1 THEN
                RAISE EXCEPTION
                    '% FAIL: Seed fixture missing',
                    test_case.test_id;
            END IF;

            RAISE EXCEPTION
                '% FAIL: Invalid value accepted',
                test_case.test_id;

        EXCEPTION
            WHEN check_violation THEN

                GET STACKED DIAGNOSTICS
                    actual_constraint = CONSTRAINT_NAME;

                IF NOT EXISTS (
                    SELECT 1
                    FROM pg_constraint
                    WHERE conname = actual_constraint
                    AND contype = 'c'
                    AND conrelid =
                        test_case.table_name::regclass
                ) THEN
                    RAISE EXCEPTION
                        '% FAIL: Unexpected constraint',
                        test_case.test_id;
                END IF;

                RAISE NOTICE
                    '% PASS: % rejected by %',
                    test_case.test_id,
                    test_case.description,
                    actual_constraint;

        END;

    END LOOP;


    -- CK-12: Valid quiz points

    UPDATE session.polls
    SET points = 20
    WHERE id =
        '00000002-0000-4000-8000-000000000004';

    GET DIAGNOSTICS affected_rows = ROW_COUNT;

    IF affected_rows <> 1 THEN
        RAISE EXCEPTION
            'CK-12 FAIL: Valid update missing';
    END IF;

    RAISE NOTICE
        'CK-12 PASS: Valid quiz points accepted';


    -- CK-13: Valid rating configuration

    UPDATE session.polls
    SET rating_min = 1,
        rating_max = 10
    WHERE id =
        '00000002-0000-4000-8000-000000000003';

    GET DIAGNOSTICS affected_rows = ROW_COUNT;

    IF affected_rows <> 1 THEN
        RAISE EXCEPTION
            'CK-13 FAIL: Valid rating update missing';
    END IF;

    RAISE NOTICE
        'CK-13 PASS: Valid rating range accepted';

END $$;

ROLLBACK;

SELECT 'All 13 check constraint tests passed' AS result;