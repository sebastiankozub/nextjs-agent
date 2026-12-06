-- Lekcja 10: kopiuje osobiste dokumenty konta właściciela (stare materiały Studio Nova z lekcji 6–7)
-- do wspólnej bazy wiedzy firmy (admin_documents / admin_chunks) – razem z embeddingami, bez ponownego liczenia.
-- Najpierw uruchom docs/lekcja-10-baza-wiedzy-firmy.sql.
-- KOPIUJE (osobiste zostają – usuń je potem na /upload, jeśli nie chcesz ich mieć dwa razy).
-- Bezpieczne do ponownego uruchomienia: dokument o tym samym tytule, który już jest w bazie firmy, jest pomijany.

do $$
declare
  owner_id uuid;
  doc record;
  new_id bigint;
  copied int := 0;
  skipped int := 0;
begin
  select id into owner_id from auth.users where lower(email) = lower('sebastiankozub@o2.pl');
  if owner_id is null then
    raise exception 'Nie znaleziono konta sebastiankozub@o2.pl';
  end if;

  for doc in
    select d.id, d.title, d.created_at from public.documents d where d.user_id = owner_id order by d.id
  loop
    if exists (select 1 from public.admin_documents a where lower(a.title) = lower(doc.title)) then
      skipped := skipped + 1;
      continue;
    end if;

    insert into public.admin_documents (title, created_at)
    values (doc.title, doc.created_at)
    returning id into new_id;

    insert into public.admin_chunks (document_id, chunk_index, content, embedding)
    select new_id, c.chunk_index, c.content, c.embedding
    from public.chunks c
    where c.document_id = doc.id
    order by c.chunk_index;

    copied := copied + 1;
  end loop;

  raise notice 'Skopiowano dokumentów: %, pominięto (już były): %', copied, skipped;
end $$;

-- Sprawdzenie: dokumenty w bazie firmy i liczba fragmentów.
select a.id, a.title, count(c.id) as fragmenty
from public.admin_documents a
left join public.admin_chunks c on c.document_id = a.id
group by a.id, a.title
order by a.id;
