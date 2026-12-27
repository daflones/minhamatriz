-- Permite excluir conexões: benefícios resgatáveis perdem o vínculo
-- (o benefício em si é mantido; sem a conexão ele não é mais utilizável).
alter table public.connection_benefits
  drop constraint if exists connection_benefits_connection_id_fkey;

alter table public.connection_benefits
  add constraint connection_benefits_connection_id_fkey
  foreign key (connection_id) references public.connections (id)
  on delete set null;
