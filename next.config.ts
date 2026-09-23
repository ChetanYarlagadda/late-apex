import type { NextConfig } from "next";
import createMDX from "@next/mdx";

const nextConfig: NextConfig = {
  // Lessons are authored as .mdx files under src/content and imported like components.
  pageExtensions: ["js", "jsx", "md", "mdx", "ts", "tsx"],
  // three.js ships ESM that Next needs to transpile for the server bundle.
  transpilePackages: ["three"],
};

const withMDX = createMDX({
  // Plugins (remark/rehype) can be added here later, e.g. remark-gfm for tables.
  options: {},
});

export default withMDX(nextConfig);
