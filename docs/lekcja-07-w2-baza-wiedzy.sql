-- Lekcja 7, W2 standard: baza wiedzy per użytkownik (documents, chunks, match_chunks).
-- Bezpieczne do ponownego uruchomienia.

-- 1. Właściciel każdego wiersza. Baza wpisuje go sama: to zalogowana osoba (auth.uid()).
alter table public.documents
  add column if not exists user_id uuid default auth.uid() references auth.users (id) on delete cascade;
alter table public.chunks
  add column if not exists user_id uuid default auth.uid() references auth.users (id) on delete cascade;

create index if not exists documents_user_id_idx on public.documents (user_id);
create index if not exists chunks_user_id_idx on public.chunks (user_id);

-- 2. RLS zostaje włączony.
alter table public.documents enable row level security;
alter table public.chunks enable row level security;

-- 3. Polityki: zalogowana osoba czyta, dodaje, zmienia i usuwa tylko swoje wiersze.
drop policy if exists "tylko wlasne dokumenty" on public.documents;
create policy "tylko wlasne dokumenty" on public.documents
  for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

-- Fragment: własny wiersz, a przy zapisie dodatkowo – tylko do WŁASNEGO dokumentu
-- (nie da się dopisać fragmentu do cudzego document_id).
drop policy if exists "tylko wlasne fragmenty" on public.chunks;
create policy "tylko wlasne fragmenty" on public.chunks
  for all to authenticated
  using ((select auth.uid()) = user_id)
  with check (
    (select auth.uid()) = user_id
    and exists (
      select 1 from public.documents d
      where d.id = document_id and d.user_id = (select auth.uid())
    )
  );

grant select, insert, update, delete on table public.documents, public.chunks to authenticated;

-- 4. Wyszukiwanie: tylko fragmenty zalogowanej osoby.
-- security invoker = funkcja działa z uprawnieniami wołającego, więc obowiązuje RLS;
-- warunek user_id = auth.uid() dodatkowo pilnuje tego wprost (i pozwala użyć indeksu).
create or replace function public.match_chunks (
  query_embedding extensions.vector(1536),
  match_count int default 3
)
returns table (id bigint, document_id bigint, title text, content text, similarity float)
language sql stable
security invoker
set search_path = public, extensions
as $$
  select c.id, c.document_id, d.title, c.content,
         1 - (c.embedding <=> query_embedding) as similarity
  from chunks c
  join documents d on d.id = c.document_id
  where c.user_id = (select auth.uid())
    and d.user_id = (select auth.uid())
  order by c.embedding <=> query_embedding
  limit match_count;
$$;

revoke execute on function public.match_chunks (extensions.vector, int) from public, anon;
grant execute on function public.match_chunks (extensions.vector, int) to authenticated, service_role;

-- 5. Dotychczasowe dokumenty Studio Nova (user_id = NULL) przypisane do konta właściciela aplikacji.
--    Jeśli konto o tym e-mailu nie istnieje, nic się nie zmieni (warunek "where exists").
update public.documents
set user_id = (select id from auth.users where email = 'sebastiankozub@o2.pl')
where user_id is null
  and exists (select 1 from auth.users where email = 'sebastiankozub@o2.pl');

update public.chunks c
set user_id = d.user_id
from public.documents d
where c.document_id = d.id
  and c.user_id is null
  and d.user_id is not null;

-- 6. Kontrola: ile dokumentów i fragmentów ma właściciela, a ile nie.
select 'documents' as tabela, count(*) filter (where user_id is not null) as z_wlascicielem,
       count(*) filter (where user_id is null) as bez_wlasciciela from public.documents
union all
select 'chunks', count(*) filter (where user_id is not null), count(*) filter (where user_id is null) from public.chunks;
