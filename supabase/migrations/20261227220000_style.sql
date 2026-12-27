-- Štýl figúrky: roztomilý (Creative Lab) alebo realistický (Image to Image a Image to 3D)
alter table public.generations add column style text not null default 'cute' check (style in ('cute', 'real'));
