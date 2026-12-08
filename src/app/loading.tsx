import { LogoLoader } from "@/components/common/logo-loader";

/**
 * Global app loading state: shown for the initial application load before any
 * section shell renders. Individual pages use their own skeleton loaders.
 */
export default function RootLoading() {
  return <LogoLoader />;
}
