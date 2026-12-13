-- TaskBot · nome e cor do robô de cada criança (S2-08)

create type robot_color as enum ('lavanda', 'aqua', 'rosa', 'pessego');

update children set robot_name = 'Faísca' where robot_name is null;

alter table children
  add column robot_color robot_color not null default 'lavanda',
  alter column robot_name set default 'Faísca',
  alter column robot_name set not null,
  add constraint children_robot_name_check check (length(btrim(robot_name)) between 1 and 20);

grant update (robot_color) on children to authenticated;
