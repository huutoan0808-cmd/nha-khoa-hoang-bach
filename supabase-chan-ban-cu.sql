-- Chặn bản cũ đè bản mới trên máy chủ (chạy ở CẢ HAI dự án Supabase: Thời Đại và Gò Quao).
-- Sự cố 28/11/2026: mỗi lần đồng bộ, máy nào cũng đẩy cả kho lên với on_conflict=id, máy chủ
-- ghi đè không xem giờ. Một máy còn giữ dữ liệu cũ đã đè mất dấu xóa -> 2.924 phiếu thu
-- Thời Đại sống lại, Gò Quao bị nhân đôi.
-- Luật: dòng gửi lên có updated_at CŨ HƠN dòng đang có thì bỏ qua (không báo lỗi).
-- Chạy lại nhiều lần vẫn an toàn.

create or replace function chan_ban_cu() returns trigger
language plpgsql as $$
begin
  if old.updated_at is not null and new.updated_at is not null
     and new.updated_at < old.updated_at then
    return null;          -- giữ nguyên dòng đang có
  end if;
  return new;
end $$;

drop trigger if exists chan_ban_cu on records;
create trigger chan_ban_cu before update on records
  for each row execute function chan_ban_cu();

do $$ begin
  if to_regclass('public.emr') is not null then
    execute 'drop trigger if exists chan_ban_cu on emr';
    execute 'create trigger chan_ban_cu before update on emr for each row execute function chan_ban_cu()';
  end if;
end $$;

select tgname, tgrelid::regclass from pg_trigger where tgname = 'chan_ban_cu';
