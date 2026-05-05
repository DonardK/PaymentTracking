-- Optional: remove legacy BANESAT projects if they still exist (cascades contracts)
delete from public.projects
where name in ('BANESAT TARA', 'BANESAT TIANI');
