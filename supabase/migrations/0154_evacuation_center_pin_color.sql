alter table public.evacuation_centers
  add column pin_color text,
  add constraint evacuation_centers_pin_color_hex
    check (pin_color ~ '^#[0-9A-Fa-f]{6}$');
