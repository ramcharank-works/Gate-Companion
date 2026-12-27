-- Correct OS course guidance using the official NPTEL course lesson list.
update public.learning_resources r
set description = 'NPTEL Operating System Fundamentals · Lectures 12–20 cover process creation and management, processes and threads, and inter-process communication. Use the Lessons tab and match lecture titles to the topic.',
    last_checked_at = now()
from public.topics t
where r.topic_id = t.id and t.name = 'Processes, Threads and System Calls';

update public.learning_resources r
set description = 'NPTEL Operating System Fundamentals · Lectures 29–35 cover process synchronization; Lectures 36–40 cover deadlock. The published course outline and lesson sequence use slightly different week labels, so follow the lecture titles rather than relying only on week numbers.',
    last_checked_at = now()
from public.topics t
where r.topic_id = t.id and t.name = 'Concurrency and Deadlocks';

update public.learning_resources r
set description = 'NPTEL Operating System Fundamentals · Lectures 23–28 cover scheduling topics. The course outline also lists CPU Scheduling in its week summary; follow the lesson titles in the Lessons tab.',
    last_checked_at = now()
from public.topics t
where r.topic_id = t.id and t.name = 'CPU and I/O Scheduling';

update public.learning_resources r
set description = 'NPTEL Operating System Fundamentals · Lectures 41–48 cover memory management; Lectures 49–55 cover virtual memory. Follow the lesson titles in the Lessons tab.',
    last_checked_at = now()
from public.topics t
where r.topic_id = t.id and t.name = 'Memory Management';

update public.learning_resources r
set description = 'MIT OpenCourseWare 6.1810 · undergraduate operating-systems engineering course. Its official description explicitly includes file systems; use the lecture notes and xv6 course materials for file-system concepts. The public course page does not provide a stable numbered week pointer, so none is invented. Supplementary, not a complete GATE-only course.',
    last_checked_at = now()
from public.topics t
where r.topic_id = t.id and t.name = 'File Systems';
