-- Uma única matriz primária por usuário: limpa duplicatas existentes
-- (mantém a mais recente) e impede novas via índice único parcial.
update public.matrices m
set is_primary = false
where m.is_primary = true
  and m.id <> (
    select m2.id from public.matrices m2
    where m2.user_id = m.user_id and m2.is_primary = true
    order by m2.created_at desc
    limit 1
  );

create unique index if not exists matrices_one_primary_per_user
  on public.matrices (user_id)
  where is_primary = true;
