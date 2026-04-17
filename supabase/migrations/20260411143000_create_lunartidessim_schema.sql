create table if not exists public."Colours" (
  "ColourName" text primary key,
  "ColourCode" text not null check ("ColourCode" ~ '^#[0-9A-Fa-f]{6}$')
);

insert into public."Colours" ("ColourName", "ColourCode")
values
  ('Red', '#FF0000'),
  ('White', '#FFFFFF'),
  ('Cyan', '#00FFFF'),
  ('Silver', '#C0C0C0'),
  ('Blue', '#0000FF'),
  ('Gray', '#808080'),
  ('Grey', '#808080'),
  ('DarkBlue', '#00008B'),
  ('Black', '#000000'),
  ('LightBlue', '#ADD8E6'),
  ('Orange', '#FFA500'),
  ('Purple', '#800080'),
  ('Brown', '#A52A2A'),
  ('Yellow', '#FFFF00'),
  ('Maroon', '#800000'),
  ('Lime', '#00FF00'),
  ('Green', '#008000'),
  ('Magenta', '#FF00FF'),
  ('Olive', '#808000'),
  ('Pink', '#FFC0CB'),
  ('Aquamarine', '#7FFFD4')
on conflict ("ColourName") do update set
  "ColourCode" = excluded."ColourCode";

create table if not exists public."LunarTidesSim" (
  "Name" text primary key,
  "ExtraText" text,
  "X" double precision not null default 0,
  "Y" double precision not null default 0,
  "Anchor" text,
  "InitialRotation" double precision not null default 0,
  "RotationRate" double precision not null default 0,
  "VisibleFrom" double precision not null default 0,
  "VisibleTo" double precision not null default 360,
  "LayerOrder" integer not null default 0 check ("LayerOrder" between 0 and 99),
  "Dim1" double precision not null default 0,
  "Dim2" double precision not null default 0,
  "OrbitRadius" double precision not null default 0,
  "Shape" text not null check ("Shape" in ('Point', 'Line', 'Circle', 'Ellipse', 'Rectangle', 'Image')),
  "Colour" text references public."Colours" ("ColourName"),
  "FillStyle" text not null default 'solid' check ("FillStyle" in ('none', 'solid')),
  "StrokeStyle" text not null default 'solid' check ("StrokeStyle" in ('solid', 'dotted')),
  "Transparency" integer not null default 100 check ("Transparency" between 1 and 100),
  "ImageUrl" text,
  "StrokeWidth" double precision not null default 1 check ("StrokeWidth" >= 0),
  "TextAlign" text not null default 'center' check ("TextAlign" in ('left', 'center', 'right')),
  "LabelVisible" boolean not null default true,
  "LabelDx" double precision not null default 0,
  "LabelDy" double precision not null default 0,
  constraint "LunarTidesSim_Image_requires_ImageUrl"
    check ("Shape" <> 'Image' or "ImageUrl" is not null)
);

create index if not exists "LunarTidesSim_LayerOrder_idx"
  on public."LunarTidesSim" ("LayerOrder");

insert into public."LunarTidesSim" (
  "Name",
  "ExtraText",
  "X",
  "Y",
  "Anchor",
  "InitialRotation",
  "RotationRate",
  "VisibleFrom",
  "VisibleTo",
  "LayerOrder",
  "Dim1",
  "Dim2",
  "OrbitRadius",
  "Shape",
  "Colour",
  "FillStyle",
  "StrokeStyle",
  "Transparency",
  "ImageUrl",
  "StrokeWidth",
  "TextAlign",
  "LabelVisible",
  "LabelDx",
  "LabelDy"
)
values
  ('Canvas', null, 0, 0, null, 0, 0, 0, 360, 0, 1024, 800, 0, 'Point', 'White', 'none', 'solid', 50, null, 0, 'center', false, 0, 0),
  ('MoonPhasePanel', 'Live moon phase indicator', -358, -322, 'Canvas', 0, 0, 0, 360, 3, 244, 92, 0, 'Rectangle', 'DarkBlue', 'solid', 'solid', 82, null, 1, 'left', true, 0, -60),
  ('SunOrbit', null, 0, 0, 'Canvas', 0, 0, 0, 360, 4, 312, 0, 0, 'Circle', 'Orange', 'none', 'dotted', 28, null, 1, 'center', false, 0, 0),
  ('MoonOrbit', null, 0, 0, 'Earth', 0, 0, 0, 360, 6, 220, 0, 0, 'Circle', 'LightBlue', 'none', 'dotted', 30, null, 1, 'center', false, 0, 0),
  ('Establishment', null, 0, 0, 'Earth', 30, 0, 0, 360, 7, 220, 0, 0, 'Line', 'Magenta', 'none', 'dotted', 46, null, 2, 'center', true, 16, -8),
  ('CombinedBulge', null, 0, 0, 'Earth', 4, 0.5, 0, 360, 19, 308, 182, 0, 'Ellipse', 'Cyan', 'solid', 'solid', 50, null, 1, 'center', false, 0, 118),
  ('CBulgeMaxisLine', null, 0, 0, 'Earth', 0, 0, 0, 360, 20, 400, 0, 0, 'Line', 'Blue', 'none', 'solid', 88, null, 2, 'center', false, 0, 0),
  ('MoonBulge', null, 0, 0, 'Earth', 0, 1.0357, 0, 360, 21, 99, 84, 0, 'Ellipse', 'Aquamarine', 'solid', 'solid', 28, null, 1, 'center', false, 0, -124),
  ('SunBulge', null, 0, 0, 'Earth', 0, 1, 0, 360, 22, 45, 40, 0, 'Ellipse', 'Yellow', 'solid', 'solid', 24, null, 1, 'center', false, 0, -104),
  ('Solar Meridian', null, 0, 0, 'Earth', 0, 1, 0, 300, 29, 312, 0, 0, 'Line', 'Yellow', 'none', 'solid', 88, null, 2, 'center', false, 0, 0),
  ('Sun', null, 0, 0, 'Earth', 0, 1, 0, 360, 30, 40, 0, 312, 'Circle', 'Magenta', 'solid', 'solid', 100, null, 2, 'center', false, 0, 78),
  ('Earth', null, 0, 0, 'Canvas', 0, 0, 0, 360, 40, 80, 80, 0, 'Image', 'Yellow', 'solid', 'solid', 100, '/earth-north-pole.svg', 1, 'center', false, 0, 92),
  ('Meridian', null, 0, 0, 'Earth', 0, 0, 0, 360, 43, 300, 0, 0, 'Line', 'Red', 'none', 'solid', 80, null, 2, 'center', true, 0, 0),
  ('Moon', null, 0, 0, 'Earth', 0, 1.0357, 0, 360, 50, 30, 0, 220, 'Circle', 'Purple', 'solid', 'solid', 100, null, 2, 'center', false, 0, 52),
  ('Lunar Meridian', null, 0, 0, 'Earth', 0, 1.0357, 0, 360, 51, 220, 0, 0, 'Line', 'Silver', 'none', 'solid', 88, null, 1, 'right', false, 50, 0)
on conflict ("Name") do update set
  "ExtraText" = excluded."ExtraText",
  "X" = excluded."X",
  "Y" = excluded."Y",
  "Anchor" = excluded."Anchor",
  "InitialRotation" = excluded."InitialRotation",
  "RotationRate" = excluded."RotationRate",
  "VisibleFrom" = excluded."VisibleFrom",
  "VisibleTo" = excluded."VisibleTo",
  "LayerOrder" = excluded."LayerOrder",
  "Dim1" = excluded."Dim1",
  "Dim2" = excluded."Dim2",
  "OrbitRadius" = excluded."OrbitRadius",
  "Shape" = excluded."Shape",
  "Colour" = excluded."Colour",
  "FillStyle" = excluded."FillStyle",
  "StrokeStyle" = excluded."StrokeStyle",
  "Transparency" = excluded."Transparency",
  "ImageUrl" = excluded."ImageUrl",
  "StrokeWidth" = excluded."StrokeWidth",
  "TextAlign" = excluded."TextAlign",
  "LabelVisible" = excluded."LabelVisible",
  "LabelDx" = excluded."LabelDx",
  "LabelDy" = excluded."LabelDy";
