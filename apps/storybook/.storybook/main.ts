import type { StorybookConfig } from "@storybook/react-native-web-vite";
import remarkGfm from "remark-gfm";

// Spike C: o framework react-native-web-vite estende o react-vite. As histórias web (DOM + CSS
// Modules) continuam iguais, e as de @taskbot/ui-native rodam com react-native-web no mesmo Storybook.
const config: StorybookConfig = {
  framework: { name: "@storybook/react-native-web-vite", options: {} },
  stories: ["../src/**/*.mdx", "../src/**/*.stories.tsx"],
  addons: [
    // remark-gfm: tabelas do Markdown nas páginas MDX (sem ele, viram texto corrido)
    { name: "@storybook/addon-docs", options: { mdxPluginOptions: { mdxCompileOptions: { remarkPlugins: [remarkGfm] } } } },
    "@storybook/addon-a11y",
  ],
  core: { disableTelemetry: true },
};

export default config;
