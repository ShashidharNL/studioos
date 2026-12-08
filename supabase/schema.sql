-- =====================================================================
-- StudioOS database
-- Run this whole file once in Supabase -> SQL Editor -> New query.
-- Safe design rules:
--   * Every row belongs to a business (one studio owner = one business).
--   * Staff can only see their own branch. Owner sees everything.
--   * Bills, payments and expenses are written ONLY through the functions
--     below, so amounts and permissions are always checked on the server.
-- =====================================================================

-- ---------------------------------------------------------------------
-- Tables
-- ---------------------------------------------------------------------

create table if not exists businesses (
  id            uuid primary key default gen_random_uuid(),
  name          text not null,
  phone         text,
  address       text,
  receipt_note  text default 'Thank you! Please bring this message when you collect your order.',
  last_order_no integer not null default 0,
  created_at    timestamptz not null default now()
);

create table if not exists branches (
  id          uuid primary key default gen_random_uuid(),
  business_id uuid not null references businesses(id) on delete cascade,
  name        text not null,
  phone       text,
  address     text,
  is_active   boolean not null default true,
  created_at  timestamptz not null default now()
);
create index if not exists branches_business_idx on branches(business_id);

create table if not exists profiles (
  id          uuid primary key references auth.users(id) on delete cascade,
  business_id uuid not null references businesses(id) on delete cascade,
  branch_id   uuid references branches(id),          -- null for owner
  full_name   text not null,
  username    text not null unique,
  role        text not null check (role in ('owner', 'staff')),
  is_active   boolean not null default true,
  created_at  timestamptz not null default now()
);
create index if not exists profiles_business_idx on profiles(business_id);

create table if not exists services (
  id          uuid primary key default gen_random_uuid(),
  business_id uuid not null references businesses(id) on delete cascade,
  name        text not null,
  price       numeric(12,2) not null default 0 check (price >= 0),
  sort_order  integer not null default 0,
  is_active   boolean not null default true,
  created_at  timestamptz not null default now()
);
create index if not exists services_business_idx on services(business_id);

create table if not exists customers (
  id          uuid primary key default gen_random_uuid(),
  business_id uuid not null references businesses(id) on delete cascade,
  name        text not null,
  phone       text not null,
  created_at  timestamptz not null default now(),
  unique (business_id, phone)
);

create table if not exists orders (
  id          uuid primary key default gen_random_uuid(),
  business_id uuid not null references businesses(id) on delete cascade,
  branch_id   uuid not null references branches(id),
  order_no    integer not null,
  customer_id uuid not null references customers(id),
  subtotal    numeric(12,2) not null check (subtotal >= 0),
  discount    numeric(12,2) not null default 0 check (discount >= 0),
  total       numeric(12,2) not null check (total >= 0),
  paid        numeric(12,2) not null default 0 check (paid >= 0),
  balance     numeric(12,2) generated always as (total - paid) stored,
  status      text not null default 'working'
              check (status in ('working', 'ready', 'delivered', 'cancelled')),
  due_date    date,
  note        text,
  created_by  uuid not null references profiles(id),
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),
  unique (business_id, order_no)
);
create index if not exists orders_branch_created_idx on orders(branch_id, created_at desc);
create index if not exists orders_customer_idx on orders(customer_id);
create index if not exists orders_due_idx on orders(business_id) where balance > 0 and status <> 'cancelled';

create table if not exists order_items (
  id          uuid primary key default gen_random_uuid(),
  order_id    uuid not null references orders(id) on delete cascade,
  business_id uuid not null references businesses(id) on delete cascade,
  name        text not null,
  qty         integer not null check (qty > 0),
  price       numeric(12,2) not null check (price >= 0),
  amount      numeric(12,2) generated always as (qty * price) stored
);
create index if not exists order_items_order_idx on order_items(order_id);

create table if not exists payments (
  id          uuid primary key default gen_random_uuid(),
  business_id uuid not null references businesses(id) on delete cascade,
  branch_id   uuid not null references branches(id),
  order_id    uuid not null references orders(id) on delete cascade,
  amount      numeric(12,2) not null check (amount > 0),
  method      text not null check (method in ('cash', 'upi', 'card', 'other')),
  received_by uuid not null references profiles(id),
  created_at  timestamptz not null default now()
);
create index if not exists payments_branch_created_idx on payments(branch_id, created_at desc);
create index if not exists payments_order_idx on payments(order_id);

create table if not exists expenses (
  id          uuid primary key default gen_random_uuid(),
  business_id uuid not null references businesses(id) on delete cascade,
  branch_id   uuid not null references branches(id),
  category    text not null,
  amount      numeric(12,2) not null check (amount > 0),
  method      text not null check (method in ('cash', 'upi', 'card', 'other')),
  note        text,
  spent_on    date not null,
  created_by  uuid not null references profiles(id),
  created_at  timestamptz not null default now()
);
create index if not exists expenses_branch_day_idx on expenses(branch_id, spent_on desc);

create table if not exists activity_log (
  id          bigint generated always as identity primary key,
  business_id uuid not null references businesses(id) on delete cascade,
  branch_id   uuid references branches(id),
  user_id     uuid references profiles(id) on delete set null,
  order_id    uuid references orders(id) on delete set null,
  action      text not null,
  details     text,
  created_at  timestamptz not null default now()
);
create index if not exists activity_business_created_idx on activity_log(business_id, created_at desc);

-- ---------------------------------------------------------------------
-- Helper functions (who is the logged in person?)
-- ---------------------------------------------------------------------

create or replace function my_business_id() returns uuid
language sql stable security definer set search_path = public as $$
  select business_id from profiles where id = auth.uid() and is_active
$$;

create or replace function my_role() returns text
language sql stable security definer set search_path = public as $$
  select role from profiles where id = auth.uid() and is_active
$$;

create or replace function my_branch_id() returns uuid
language sql stable security definer set search_path = public as $$
  select branch_id from profiles where id = auth.uid() and is_active
$$;

create or replace function can_see_branch(p_branch uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from profiles p
    join branches b on b.id = p_branch and b.business_id = p.business_id
    where p.id = auth.uid() and p.is_active
      and (p.role = 'owner' or p.branch_id = p_branch)
  )
$$;

create or replace function today_ist() returns date
language sql stable as $$
  select (now() at time zone 'Asia/Kolkata')::date
$$;

-- Returns the active profile of the caller or raises an error.
create or replace function require_me() returns profiles
language plpgsql stable security definer set search_path = public as $$
declare v profiles;
begin
  select * into v from profiles where id = auth.uid() and is_active;
  if not found then
    raise exception 'Please log in again.';
  end if;
  return v;
end $$;

create or replace function write_log(
  p_business uuid, p_branch uuid, p_user uuid, p_order uuid, p_action text, p_details text
) returns void
language sql security definer set search_path = public as $$
  insert into activity_log(business_id, branch_id, user_id, order_id, action, details)
  values (p_business, p_branch, p_user, p_order, p_action, p_details)
$$;

-- Used by the app for settings changes (staff added, price changed, etc.)
create or replace function log_event(p_action text, p_details text) returns void
language plpgsql security definer set search_path = public as $$
declare v_me profiles := require_me();
begin
  perform write_log(v_me.business_id, v_me.branch_id, v_me.id, null, p_action, p_details);
end $$;

-- ---------------------------------------------------------------------
-- Bills
-- ---------------------------------------------------------------------

create or replace function create_order(
  p_branch_id      uuid,
  p_customer_name  text,
  p_customer_phone text,
  p_items          jsonb,      -- [{ "name": "Passport photo", "qty": 1, "price": 100 }]
  p_discount       numeric,
  p_paid           numeric,
  p_method         text,
  p_due_date       date,
  p_note           text,
  p_delivered      boolean
) returns uuid
language plpgsql security definer set search_path = public as $$
declare
  v_me       profiles := require_me();
  v_phone    text;
  v_name     text := trim(coalesce(p_customer_name, ''));
  v_item     jsonb;
  v_subtotal numeric := 0;
  v_discount numeric := coalesce(p_discount, 0);
  v_paid     numeric := coalesce(p_paid, 0);
  v_total    numeric;
  v_customer uuid;
  v_order    uuid;
  v_no       integer;
begin
  if not exists (select 1 from branches where id = p_branch_id and business_id = v_me.business_id and is_active) then
    raise exception 'Shop not found.';
  end if;
  if v_me.role <> 'owner' and v_me.branch_id is distinct from p_branch_id then
    raise exception 'You can only make bills for your own shop.';
  end if;

  v_phone := regexp_replace(coalesce(p_customer_phone, ''), '\D', '', 'g');
  if length(v_phone) = 12 and left(v_phone, 2) = '91' then v_phone := right(v_phone, 10); end if;
  if length(v_phone) <> 10 then raise exception 'Mobile number must be 10 digits.'; end if;
  if v_name = '' then raise exception 'Please enter customer name.'; end if;

  if jsonb_typeof(p_items) <> 'array' or jsonb_array_length(p_items) = 0 then
    raise exception 'Please add at least one item.';
  end if;
  for v_item in select * from jsonb_array_elements(p_items) loop
    if trim(coalesce(v_item->>'name', '')) = ''
       or coalesce((v_item->>'qty')::int, 0) < 1
       or coalesce((v_item->>'price')::numeric, -1) < 0 then
      raise exception 'Please check the items. Each item needs a name, quantity and price.';
    end if;
    v_subtotal := v_subtotal + (v_item->>'qty')::int * (v_item->>'price')::numeric;
  end loop;

  if v_discount < 0 or v_discount > v_subtotal then raise exception 'Discount cannot be more than the bill.'; end if;
  v_total := v_subtotal - v_discount;
  if v_paid < 0 or v_paid > v_total then raise exception 'Paid amount cannot be more than the bill total.'; end if;
  if v_paid > 0 and p_method not in ('cash', 'upi', 'card', 'other') then raise exception 'Choose Cash or UPI.'; end if;

  insert into customers(business_id, name, phone)
  values (v_me.business_id, v_name, v_phone)
  on conflict (business_id, phone) do update set name = excluded.name
  returning id into v_customer;

  update businesses set last_order_no = last_order_no + 1
  where id = v_me.business_id
  returning last_order_no into v_no;

  insert into orders(business_id, branch_id, order_no, customer_id, subtotal, discount, total, paid,
                     status, due_date, note, created_by)
  values (v_me.business_id, p_branch_id, v_no, v_customer, v_subtotal, v_discount, v_total, v_paid,
          case when p_delivered then 'delivered' else 'working' end,
          case when p_delivered then null else p_due_date end,
          nullif(trim(coalesce(p_note, '')), ''), v_me.id)
  returning id into v_order;

  insert into order_items(order_id, business_id, name, qty, price)
  select v_order, v_me.business_id, trim(e->>'name'), (e->>'qty')::int, (e->>'price')::numeric
  from jsonb_array_elements(p_items) e;

  if v_paid > 0 then
    insert into payments(business_id, branch_id, order_id, amount, method, received_by)
    values (v_me.business_id, p_branch_id, v_order, v_paid, p_method, v_me.id);
  end if;

  perform write_log(v_me.business_id, p_branch_id, v_me.id, v_order, 'Bill made',
    format('Bill #%s for %s. Total Rs %s, paid Rs %s', v_no, v_name, v_total, v_paid));
  return v_order;
end $$;

create or replace function add_payment(p_order_id uuid, p_amount numeric, p_method text) returns void
language plpgsql security definer set search_path = public as $$
declare
  v_me profiles := require_me();
  v_o  orders;
begin
  select * into v_o from orders where id = p_order_id and business_id = v_me.business_id for update;
  if not found or not can_see_branch(v_o.branch_id) then raise exception 'Bill not found.'; end if;
  if v_o.status = 'cancelled' then raise exception 'This bill is cancelled.'; end if;
  if coalesce(p_amount, 0) <= 0 then raise exception 'Enter the amount received.'; end if;
  if p_amount > v_o.balance then raise exception 'Amount is more than the balance (Rs %).', v_o.balance; end if;
  if p_method not in ('cash', 'upi', 'card', 'other') then raise exception 'Choose Cash or UPI.'; end if;

  insert into payments(business_id, branch_id, order_id, amount, method, received_by)
  values (v_me.business_id, v_o.branch_id, v_o.id, p_amount, p_method, v_me.id);
  update orders set paid = paid + p_amount, updated_at = now() where id = v_o.id;

  perform write_log(v_me.business_id, v_o.branch_id, v_me.id, v_o.id, 'Money received',
    format('Rs %s by %s for bill #%s', p_amount, upper(p_method), v_o.order_no));
end $$;

create or replace function delete_payment(p_payment_id uuid) returns void
language plpgsql security definer set search_path = public as $$
declare
  v_me profiles := require_me();
  v_p  payments;
  v_no integer;
begin
  if v_me.role <> 'owner' then raise exception 'Only the owner can remove a payment.'; end if;
  select * into v_p from payments where id = p_payment_id and business_id = v_me.business_id;
  if not found then raise exception 'Payment not found.'; end if;
  perform 1 from orders where id = v_p.order_id for update;
  delete from payments where id = v_p.id;
  update orders set paid = paid - v_p.amount, updated_at = now() where id = v_p.order_id
  returning order_no into v_no;
  perform write_log(v_me.business_id, v_p.branch_id, v_me.id, v_p.order_id, 'Payment removed',
    format('Rs %s (%s) removed from bill #%s', v_p.amount, upper(v_p.method), v_no));
end $$;

create or replace function set_order_status(p_order_id uuid, p_status text) returns void
language plpgsql security definer set search_path = public as $$
declare
  v_me profiles := require_me();
  v_o  orders;
begin
  select * into v_o from orders where id = p_order_id and business_id = v_me.business_id for update;
  if not found or not can_see_branch(v_o.branch_id) then raise exception 'Bill not found.'; end if;
  if p_status not in ('working', 'ready', 'delivered', 'cancelled') then raise exception 'Wrong status.'; end if;
  if v_o.status = 'cancelled' then raise exception 'This bill is cancelled.'; end if;
  if p_status = 'cancelled' and v_me.role <> 'owner' then raise exception 'Only the owner can cancel a bill.'; end if;
  if v_o.status = p_status then return; end if;

  update orders set status = p_status, updated_at = now() where id = v_o.id;
  perform write_log(v_me.business_id, v_o.branch_id, v_me.id, v_o.id, 'Status changed',
    format('Bill #%s: %s -> %s', v_o.order_no, v_o.status, p_status));
end $$;

-- ---------------------------------------------------------------------
-- Expenses
-- ---------------------------------------------------------------------

create or replace function add_expense(
  p_branch_id uuid, p_category text, p_amount numeric, p_method text, p_note text, p_spent_on date
) returns void
language plpgsql security definer set search_path = public as $$
declare
  v_me  profiles := require_me();
  v_day date := coalesce(p_spent_on, today_ist());
begin
  if not exists (select 1 from branches where id = p_branch_id and business_id = v_me.business_id and is_active) then
    raise exception 'Shop not found.';
  end if;
  if v_me.role <> 'owner' then
    if v_me.branch_id is distinct from p_branch_id then raise exception 'You can only add expenses for your own shop.'; end if;
    v_day := today_ist();   -- staff can only write today's expenses
  end if;
  if v_day > today_ist() then raise exception 'Date cannot be in the future.'; end if;
  if coalesce(p_amount, 0) <= 0 then raise exception 'Enter the amount.'; end if;
  if trim(coalesce(p_category, '')) = '' then raise exception 'Choose what the money was spent on.'; end if;
  if p_method not in ('cash', 'upi', 'card', 'other') then raise exception 'Choose Cash or UPI.'; end if;

  insert into expenses(business_id, branch_id, category, amount, method, note, spent_on, created_by)
  values (v_me.business_id, p_branch_id, trim(p_category), p_amount, p_method,
          nullif(trim(coalesce(p_note, '')), ''), v_day, v_me.id);
  perform write_log(v_me.business_id, p_branch_id, v_me.id, null, 'Expense added',
    format('Rs %s for %s (%s)', p_amount, trim(p_category), upper(p_method)));
end $$;

create or replace function delete_expense(p_expense_id uuid) returns void
language plpgsql security definer set search_path = public as $$
declare
  v_me profiles := require_me();
  v_e  expenses;
begin
  if v_me.role <> 'owner' then raise exception 'Only the owner can delete an expense.'; end if;
  select * into v_e from expenses where id = p_expense_id and business_id = v_me.business_id;
  if not found then raise exception 'Expense not found.'; end if;
  delete from expenses where id = v_e.id;
  perform write_log(v_me.business_id, v_e.branch_id, v_me.id, null, 'Expense deleted',
    format('Rs %s for %s on %s', v_e.amount, v_e.category, v_e.spent_on));
end $$;

-- ---------------------------------------------------------------------
-- Reports (security invoker: the normal access rules apply)
-- p_branch = null means "all branches I am allowed to see".
-- ---------------------------------------------------------------------

create or replace function period_report(p_from date, p_to date, p_branch uuid default null) returns jsonb
language sql stable security invoker set search_path = public as $$
  with
  o as (
    select * from orders
    where status <> 'cancelled'
      and (created_at at time zone 'Asia/Kolkata')::date between p_from and p_to
      and (p_branch is null or branch_id = p_branch)
  ),
  p as (
    select * from payments
    where (created_at at time zone 'Asia/Kolkata')::date between p_from and p_to
      and (p_branch is null or branch_id = p_branch)
  ),
  e as (
    select * from expenses
    where spent_on between p_from and p_to
      and (p_branch is null or branch_id = p_branch)
  ),
  days as (
    select d::date as day from generate_series(p_from, p_to, interval '1 day') d
  )
  select jsonb_build_object(
    'sales',          coalesce((select sum(total) from o), 0),
    'bills',          (select count(*) from o),
    'discount',       coalesce((select sum(discount) from o), 0),
    'received',       coalesce((select sum(amount) from p), 0),
    'received_cash',  coalesce((select sum(amount) from p where method = 'cash'), 0),
    'received_upi',   coalesce((select sum(amount) from p where method = 'upi'), 0),
    'received_other', coalesce((select sum(amount) from p where method in ('card', 'other')), 0),
    'expenses',       coalesce((select sum(amount) from e), 0),
    'expenses_cash',  coalesce((select sum(amount) from e where method = 'cash'), 0),
    'days', coalesce((
      select jsonb_agg(jsonb_build_object(
        'day', days.day,
        'sales',    coalesce((select sum(total)  from o where (o.created_at at time zone 'Asia/Kolkata')::date = days.day), 0),
        'bills',    (select count(*) from o where (o.created_at at time zone 'Asia/Kolkata')::date = days.day),
        'received', coalesce((select sum(amount) from p where (p.created_at at time zone 'Asia/Kolkata')::date = days.day), 0),
        'expenses', coalesce((select sum(amount) from e where e.spent_on = days.day), 0)
      ) order by days.day desc)
      from days
    ), '[]'::jsonb),
    'expense_categories', coalesce((
      select jsonb_agg(jsonb_build_object('category', category, 'amount', amt) order by amt desc)
      from (select category, sum(amount) amt from e group by category) x
    ), '[]'::jsonb),
    'staff', coalesce((
      select jsonb_agg(jsonb_build_object('name', pr.full_name, 'bills', coalesce(ob.bills, 0),
                                          'sales', coalesce(ob.sales, 0), 'received', coalesce(pb.received, 0))
                       order by coalesce(pb.received, 0) desc)
      from profiles pr
      left join (select created_by, count(*) bills, sum(total) sales from o group by created_by) ob on ob.created_by = pr.id
      left join (select received_by, sum(amount) received from p group by received_by) pb on pb.received_by = pr.id
      where pr.business_id = my_business_id() and (ob.bills is not null or pb.received is not null)
    ), '[]'::jsonb)
  )
$$;

create or replace function dues_summary(p_branch uuid default null) returns jsonb
language sql stable security invoker set search_path = public as $$
  select jsonb_build_object(
    'due_total',  coalesce(sum(balance) filter (where balance > 0), 0),
    'due_count',  count(*) filter (where balance > 0),
    'working',    count(*) filter (where status = 'working'),
    'ready',      count(*) filter (where status = 'ready')
  )
  from orders
  where status <> 'cancelled'
    and (status <> 'delivered' or balance > 0)
    and (p_branch is null or branch_id = p_branch)
$$;

-- ---------------------------------------------------------------------
-- Row level security
-- ---------------------------------------------------------------------

alter table businesses   enable row level security;
alter table branches     enable row level security;
alter table profiles     enable row level security;
alter table services     enable row level security;
alter table customers    enable row level security;
alter table orders       enable row level security;
alter table order_items  enable row level security;
alter table payments     enable row level security;
alter table expenses     enable row level security;
alter table activity_log enable row level security;

drop policy if exists "read own business" on businesses;
create policy "read own business" on businesses for select to authenticated
  using (id = my_business_id());
drop policy if exists "owner edits business" on businesses;
create policy "owner edits business" on businesses for update to authenticated
  using (id = my_business_id() and my_role() = 'owner')
  with check (id = my_business_id());

drop policy if exists "read branches" on branches;
create policy "read branches" on branches for select to authenticated
  using (business_id = my_business_id());
drop policy if exists "owner adds branches" on branches;
create policy "owner adds branches" on branches for insert to authenticated
  with check (business_id = my_business_id() and my_role() = 'owner');
drop policy if exists "owner edits branches" on branches;
create policy "owner edits branches" on branches for update to authenticated
  using (business_id = my_business_id() and my_role() = 'owner')
  with check (business_id = my_business_id());

drop policy if exists "read team" on profiles;
create policy "read team" on profiles for select to authenticated
  using (business_id = my_business_id());

drop policy if exists "read services" on services;
create policy "read services" on services for select to authenticated
  using (business_id = my_business_id());
drop policy if exists "owner adds services" on services;
create policy "owner adds services" on services for insert to authenticated
  with check (business_id = my_business_id() and my_role() = 'owner');
drop policy if exists "owner edits services" on services;
create policy "owner edits services" on services for update to authenticated
  using (business_id = my_business_id() and my_role() = 'owner')
  with check (business_id = my_business_id());

drop policy if exists "read customers" on customers;
create policy "read customers" on customers for select to authenticated
  using (business_id = my_business_id());

drop policy if exists "read orders" on orders;
create policy "read orders" on orders for select to authenticated
  using (can_see_branch(branch_id));

drop policy if exists "read order items" on order_items;
create policy "read order items" on order_items for select to authenticated
  using (exists (select 1 from orders o where o.id = order_id and can_see_branch(o.branch_id)));

drop policy if exists "read payments" on payments;
create policy "read payments" on payments for select to authenticated
  using (can_see_branch(branch_id));

drop policy if exists "read expenses" on expenses;
create policy "read expenses" on expenses for select to authenticated
  using (can_see_branch(branch_id));

drop policy if exists "owner reads activity" on activity_log;
create policy "owner reads activity" on activity_log for select to authenticated
  using (business_id = my_business_id() and my_role() = 'owner');

-- ---------------------------------------------------------------------
-- Grants (what the logged in app user may touch directly)
-- ---------------------------------------------------------------------

revoke all on all tables in schema public from anon, authenticated;
revoke execute on all functions in schema public from public, anon;

grant select on businesses, branches, profiles, services, customers, orders,
                order_items, payments, expenses, activity_log to authenticated;
grant update (name, phone, address, receipt_note) on businesses to authenticated;
grant insert (business_id, name, phone, address), update (name, phone, address, is_active) on branches to authenticated;
grant insert (business_id, name, price, sort_order), update (name, price, sort_order, is_active) on services to authenticated;

grant execute on function
  my_business_id(), my_role(), my_branch_id(), can_see_branch(uuid), today_ist(),
  log_event(text, text),
  create_order(uuid, text, text, jsonb, numeric, numeric, text, date, text, boolean),
  add_payment(uuid, numeric, text), delete_payment(uuid), set_order_status(uuid, text),
  add_expense(uuid, text, numeric, text, text, date), delete_expense(uuid),
  period_report(date, date, uuid), dues_summary(uuid)
to authenticated;

-- require_me and write_log are internal helpers: not callable from the app.
revoke execute on function require_me(), write_log(uuid, uuid, uuid, uuid, text, text) from authenticated;
