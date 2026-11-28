import { addons } from "storybook/manager-api";
import { create } from "storybook/theming";

addons.setConfig({
  theme: create({
    base: "light",
    brandTitle: "TaskBot · Design System",
    brandUrl: "https://github.com/fiap-6frnt-tech-challenge/taskbot",
    colorPrimary: "#5B4BDB",
    colorSecondary: "#5B4BDB",
  }),
});
