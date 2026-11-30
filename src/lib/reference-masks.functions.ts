import { createServerFn } from "@tanstack/react-start";

export const getReferenceMasks =
  createServerFn({ method: "GET" })
  .handler(async () => {
    const { requireDisparoUser } =
      await import("./disparo-auth.server");

    await requireDisparoUser();

    const { readReferenceMasks } =
      await import("./reference-masks.server");

    return readReferenceMasks();
  });
