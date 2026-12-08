DO $catalog$
BEGIN
    -- An existing starter_key column records a successful earlier manual import.
    IF EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_schema = 'public' AND table_name = 'module' AND column_name = 'starter_key'
    ) THEN
        RETURN;
    END IF;

    ALTER TABLE public.module ADD COLUMN starter_key varchar(255) UNIQUE;

    WITH starter_course AS (
        INSERT INTO public.course (title, description)
        VALUES ('Introduction to Computer Science', 'See how computers use information and follow instructions.')
        RETURNING course_id
    )
    INSERT INTO public.module (course_id, title, sequence_order, starter_key)
    SELECT course_id, title, lesson_number, 'computer-science:' || (lesson_number - 1)
    FROM starter_course CROSS JOIN (VALUES
        (1, 'Computing in everyday life'),
        (2, 'What is an algorithm?'),
        (3, 'From steps to a program'),
        (4, 'Hardware and software'),
        (5, 'Find and fix an error')
    ) AS starter_lesson(lesson_number, title);

    WITH starter_course AS (
        INSERT INTO public.course (title, description)
        VALUES ('Break Down a Problem', 'Turn a big task into smaller steps you can test.')
        RETURNING course_id
    )
    INSERT INTO public.module (course_id, title, sequence_order, starter_key)
    SELECT course_id, title, lesson_number, 'problem-solving:' || (lesson_number - 1)
    FROM starter_course CROSS JOIN (VALUES
        (1, 'Start with the goal'),
        (2, 'Split the task'),
        (3, 'Reuse a solution'),
        (4, 'Spot a pattern'),
        (5, 'Choose what matters')
    ) AS starter_lesson(lesson_number, title);

    WITH starter_course AS (
        INSERT INTO public.course (title, description)
        VALUES ('Organize Data', 'Explore lists, queues, and ways to look things up.')
        RETURNING course_id
    )
    INSERT INTO public.module (course_id, title, sequence_order, starter_key)
    SELECT course_id, title, lesson_number, 'data-structures:' || (lesson_number - 1)
    FROM starter_course CROSS JOIN (VALUES
        (1, 'Make a list'),
        (2, 'Take turns with a queue'),
        (3, 'Look up a value'),
        (4, 'Use a stack'),
        (5, 'Find a unique item')
    ) AS starter_lesson(lesson_number, title);
END;
$catalog$;
