import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";

import { SUPPORTED_LOCALES } from "@agent-native/core/client/i18n";

import { i18nCatalog } from "../app/i18n/catalog";

// Use the toolkit's own message nesting, aliases and app overrides. Vite can
// then split the compiled catalogs into one browser chunk per language.
export async function prepareClassroomLocales() {
  const directory = path.resolve(".generated/classroom-locales");
  await mkdir(directory, { recursive: true });
  await Promise.all(SUPPORTED_LOCALES.map(async (locale) => {
    const messages = locale === i18nCatalog.sourceLocale
      ? i18nCatalog.messages
      : await i18nCatalog.loadMessages(locale);
    if (!messages) throw new Error("Missing classroom messages: " + locale);
    const file = path.join(directory, locale + ".json");
    const json = JSON.stringify(messages);
    if (await readFile(file, "utf8").catch(() => null) !== json)
      await writeFile(file, json);
  }));
}
