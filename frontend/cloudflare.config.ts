import { bindings, defineConfig, defineWorker } from "cf/config";

export default defineConfig({
  worker: defineWorker({
    name: "uospots",
    entrypoint: "vinext/server/fetch-handler",
    compatibilityDate: "2026-11-22",
    compatibilityFlags: ["nodejs_compat"],
    assets: {
      htmlHandling: "none",
      notFoundHandling: "none",
      runWorkerFirst: ["/*", "!/_next/static/*", "!/*/_next/static/*"],
    },
    env: {
      ASSETS: bindings.assets(),
      IMAGES: bindings.images(),
      AVAILABILITY_BUCKET: bindings.r2({
        name: "uospots-availability",
        dev: { remote: true },
      }),
      ROUTING_SERVICE: bindings.worker({
        worker: "uospots-routing",
        dev: { remote: true },
      }),
      ROUTING_SERVICE_URL: bindings.secret(),
      ROUTING_SERVICE_TOKEN: bindings.secret(),
    },
  }),
});
