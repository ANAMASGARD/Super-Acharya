import {
  createAgentNativeI18nCatalog,
  type LocaleMessages,
} from "@agent-native/core/client/i18n";

const sources = import.meta.glob<LocaleMessages>(
  "/.generated/classroom-locales/en-US.json",
  { eager: true, import: "default" },
);
const locales = import.meta.glob<LocaleMessages>(
  ["/.generated/classroom-locales/*.json", "!**/en-US.json"],
  { import: "default" },
);
const english = Object.values(sources)[0];
if (!english) throw new Error("Missing compiled English classroom messages.");

export const i18nCatalog = createAgentNativeI18nCatalog({
  messages: english,
  localeLoaders: Object.fromEntries(
    Object.entries(locales).map(([file, load]) => [
      file.substring(file.lastIndexOf("/") + 1, file.length - ".json".length),
      load,
    ]),
  ),
});
